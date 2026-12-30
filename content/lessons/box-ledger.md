# Box: Ledger  ·  medium

**Skills:** SQL injection, UNION extraction, hash cracking, credential reuse, writable cron privesc.

An invoice search talks straight to the database. Read a table it should not expose, crack what
you find, reuse the password over SSH, then notice a root cron job you are allowed to edit.

## Your plan
1. Confirm the search field is injectable (a lone single quote).
2. UNION-extract the `staff` table — usernames and password hashes.
3. Crack the hash; the password is reused for SSH.
4. On the box, enumerate cron. A root job runs a script your group can write.

Lessons: **SQL injection**, then **Password & hash cracking**.
