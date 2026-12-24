const STORE_ORIGIN = "https://sagerstore.mitiendanube.com";

function normalizeStorePath(value) {
  try {
    const url = new URL(value, STORE_ORIGIN);
    if (url.origin !== STORE_ORIGIN || !/^\/productos\/[^/]+\/?$/.test(url.pathname)) return null;
    return url.pathname.replace(/\/+$/, "") + "/";
  } catch {
    return null;
  }
}

export function buildSetProductIndex(catalog) {
  const source = catalog && catalog.products && typeof catalog.products === "object"
    ? catalog.products
    : null;
  if (!source) throw new Error("El catálogo datos-lego.json no contiene products.");

  const index = new Map();
  for (const [key, item] of Object.entries(source)) {
    if (!item || typeof item !== "object") continue;
    const setNumber = String(item.setNumber || key).trim();
    const path = normalizeStorePath(item.productUrl);
    if (!/^\d{4,8}$/.test(setNumber) || !path) continue;
    if (!index.has(setNumber)) index.set(setNumber, { setNumber, path, productUrl: STORE_ORIGIN + path });
  }
  return index;
}

export function mergeLegoSourceData(previousProducts, catalog, preorderProducts, retirementProducts, checkedAt) {
  const index = buildSetProductIndex(catalog);
  const nextProducts = { ...(previousProducts || {}) };
  const preorderBySet = new Map();
  const retirementSetNumbers = new Set();

  for (const item of preorderProducts || []) {
    if (item && item.setNumber && (item.launchStatus === "preventa" || item.needsReview)) {
      preorderBySet.set(String(item.setNumber), item);
    }
  }
  for (const item of retirementProducts || []) {
    if (item && item.setNumber) retirementSetNumbers.add(String(item.setNumber));
  }

  let mappedPreorders = 0;
  let mappedRetirements = 0;
  let conflicts = 0;
  const unmappedSetNumbers = [];

  for (const setNumber of new Set([...preorderBySet.keys(), ...retirementSetNumbers])) {
    const mapping = index.get(setNumber);
    if (!mapping) {
      unmappedSetNumbers.push(setNumber);
      continue;
    }

    const previous = nextProducts[mapping.path] && typeof nextProducts[mapping.path] === "object"
      ? nextProducts[mapping.path]
      : {};
    const preorder = preorderBySet.get(setNumber) || null;
    const preorderSignal = !!(preorder && (preorder.launchStatus === "preventa" || preorder.needsReview));
    const wasRetired = !!(previous.retirement && previous.retirement.detected === true);
    const isRetired = wasRetired || retirementSetNumbers.has(setNumber);
    let decision = resolveMutuallyExclusiveStatus(preorderSignal, isRetired);
    if (preorder && preorder.needsReview && !isRetired && !decision.needsReview) {
      decision = { status: null, needsReview: true, reason: "fecha_preventa_no_detectada" };
    }
    const retirement = retirementSetNumbers.has(setNumber)
      ? mergeRetirementDetection(previous, checkedAt, "https://www.lego.com/es-us/categories/last-chance-to-buy")
      : previous.retirement || null;

    const confirmedLaunchMonth = preorder && preorder.launchStatus === "preventa" && preorder.launchMonth
      ? preorder.launchMonth
      : (previous.launchMonth || null);
    const checkedDate = new Date(checkedAt || Date.now());
    const monthParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Guayaquil", year: "numeric", month: "2-digit"
    }).formatToParts(checkedDate);
    const currentYear = Number(monthParts.find((part) => part.type === "year").value);
    const currentMonthNumber = Number(monthParts.find((part) => part.type === "month").value);
    const currentMonth = currentYear * 12 + currentMonthNumber - 1;
    const lifecycle = confirmedLaunchMonth
      ? resolveLaunchLifecycle(confirmedLaunchMonth, currentMonth, previous.expiredLaunchMonth || null)
      : {
          status: previous.status === "expired" ? "expired" : (previous.status || "pending"),
          expiredLaunchMonth: previous.expiredLaunchMonth || null
        };

    const record = {
      ...previous,
      status: lifecycle.status,
      expiredLaunchMonth: lifecycle.expiredLaunchMonth,
      path: mapping.path,
      legoSetNumber: setNumber,
      retirement,
      legoSource: {
        ...(previous.legoSource || {}),
        checkedAt,
        status: decision.status,
        needsReview: decision.needsReview,
        reviewReason: decision.reason,
        sourceUrl: preorder && preorder.url
          ? preorder.url
          : (retirement ? retirement.sourceUrl : (previous.legoSource && previous.legoSource.sourceUrl) || null)
      }
    };

    // Una fecha de lanzamiento confirmada se conserva aunque el set salga del
    // catálogo de novedades: así NOVEDAD dura hasta completar sus dos meses.
    if (preorder && preorder.launchStatus === "preventa" && preorder.launchMonth && !decision.needsReview) {
      record.launchMonth = preorder.launchMonth;
      record.availabilityDate = preorder.availabilityDate || null;
      // La sincronización no puede reactivar una NOVEDAD cuyo ciclo ya expiró.
      record.status = lifecycle.status;
      record.expiredLaunchMonth = lifecycle.expiredLaunchMonth;
      record.legoSource.title = preorder.title || record.legoSource.title || null;
      record.legoSource.preorderDetected = true;
      mappedPreorders++;
    } else if (!previous.launchMonth && preorder && preorder.needsReview) {
      record.legoSource.preorderDetected = true;
    }

    if (retirementSetNumbers.has(setNumber)) mappedRetirements++;
    if (decision.needsReview) conflicts++;
    nextProducts[mapping.path] = record;
  }

  return {
    products: nextProducts,
    stats: {
      mappedPreorders,
      mappedRetirements,
      conflicts,
      unmappedSetNumbers: unmappedSetNumbers.sort(),
      mappedSetCount: index.size
    }
  };
}

export function resolveLaunchLifecycle(launchMonth, currentMonth, expiredLaunchMonth = null) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(launchMonth || "")) {
    return { status: "pending", expiredLaunchMonth: expiredLaunchMonth || null };
  }
  if (expiredLaunchMonth === launchMonth) {
    return { status: "expired", expiredLaunchMonth };
  }
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(launchMonth);
  const launchIndex = Number(match[1]) * 12 + Number(match[2]) - 1;
  if (currentMonth - launchIndex >= 2) {
    return { status: "expired", expiredLaunchMonth: launchMonth };
  }
  return {
    status: "active",
    expiredLaunchMonth: expiredLaunchMonth && expiredLaunchMonth !== launchMonth ? null : expiredLaunchMonth
  };
}

export function expireLaunchRecords(products, currentMonth) {
  const nextProducts = { ...(products || {}) };
  let expiredCount = 0;
  for (const [path, record] of Object.entries(nextProducts)) {
    if (!record || !record.launchMonth || record.status === "expired") continue;
    const lifecycle = resolveLaunchLifecycle(
      record.launchMonth,
      currentMonth,
      record.expiredLaunchMonth || null
    );
    if (lifecycle.status === "expired") {
      nextProducts[path] = {
        ...record,
        status: "expired",
        expiredLaunchMonth: lifecycle.expiredLaunchMonth
      };
      expiredCount++;
    }
  }
  return { products: nextProducts, expiredCount };
}

export function resolveMutuallyExclusiveStatus(preorder, retirement) {
  if (preorder && retirement) {
    return { status: null, needsReview: true, reason: "preventa_y_retirada" };
  }
  if (preorder) return { status: "preventa", needsReview: false, reason: null };
  if (retirement) return { status: "retirada", needsReview: false, reason: null };
  return { status: null, needsReview: false, reason: null };
}

export function mergeRetirementDetection(previous, detectedAt, sourceUrl) {
  const existing = previous && previous.retirement && typeof previous.retirement === "object"
    ? previous.retirement
    : null;
  if (existing && existing.detected === true) return existing;
  return {
    detected: true,
    detectedAt: detectedAt || new Date().toISOString(),
    sourceUrl: sourceUrl || null
  };
}
