import pathlib
import sqlite3
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
MIGRATIONS = sorted((ROOT / "workers/creadores-portal/migrations").glob("*.sql"))


class CreatorPortalSchemaTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("PRAGMA foreign_keys = ON")
        for migration in MIGRATIONS:
            self.db.executescript(migration.read_text(encoding="utf-8"))

    def tearDown(self):
        self.db.close()

    def test_expected_tables_exist(self):
        names = {row[0] for row in self.db.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
        expected = {
            "creator_accounts",
            "creator_invitations",
            "creator_sessions",
            "creator_password_resets",
            "creator_security_events",
            "creator_public_rate_limits",
        }
        self.assertTrue(expected.issubset(names))

    def test_account_status_is_constrained(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO creator_accounts (id, creator_id, email, email_normalized, status, created_at) "
                "VALUES ('a', 'CRE-1', 'a@example.com', 'a@example.com', 'unknown', '2027-01-01')"
            )

    def test_creator_id_is_unique(self):
        self.db.execute(
            "INSERT INTO creator_accounts (id, creator_id, email, email_normalized, status, created_at) "
            "VALUES ('a', 'CRE-1', 'a@example.com', 'a@example.com', 'invited', '2027-01-01')"
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO creator_accounts (id, creator_id, email, email_normalized, status, created_at) "
                "VALUES ('b', 'CRE-1', 'b@example.com', 'b@example.com', 'invited', '2027-01-01')"
            )

    def test_public_rate_limit_table_stores_keyed_hash_and_count(self):
        self.db.execute(
            "INSERT INTO creator_public_rate_limits VALUES "
            "('keyed-hash', '2027-01-01T00:00:00Z', 1, '2027-01-01T00:00:00Z')"
        )
        row = self.db.execute(
            "SELECT email_key, request_count FROM creator_public_rate_limits"
        ).fetchone()
        self.assertEqual(row, ("keyed-hash", 1))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO creator_public_rate_limits VALUES "
                "('other', '2027-01-01T00:00:00Z', -1, '2027-01-01T00:00:00Z')"
            )

    def test_invitation_token_hash_is_unique(self):
        self.db.execute(
            "INSERT INTO creator_accounts (id, creator_id, email, email_normalized, status, created_at) "
            "VALUES ('a', 'CRE-1', 'a@example.com', 'a@example.com', 'invited', '2027-01-01')"
        )
        row = (
            "i1", "CRE-1", "hash-1", "a@example.com", "2027-01-01",
            "2027-01-02", None, None, "req-1", "admin"
        )
        self.db.execute("INSERT INTO creator_invitations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", row)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO creator_invitations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                ("i2", "CRE-1", "hash-1", "a@example.com", "2027-01-01", "2027-01-02", None, None, "req-2", "admin")
            )


if __name__ == "__main__":
    unittest.main()
