# CLI Account Registry System (Go)

This is a single-executable Go CLI application for an internal enterprise account registry.

## Features

- Signup with:
  - `username`
  - `password`
  - `role` (`admin`, `auditor`, `analyst`)
- Login with credential validation.
- Duplicate usernames are blocked.
- Account data persisted in `accounts.json`.
- Auto-load records on startup.
- Creates `accounts.json` automatically if missing.
- Gracefully handles corrupted JSON by:
  - backing it up to `accounts.corrupt.<timestamp>.json`
  - creating a fresh `accounts.json`
- Passwords are encrypted using AES-GCM (recoverable only by the application key).
- If stored encrypted password values are manually altered, authentication fails.

## Account JSON Format

The file uses this structure:

```json
{
  "users": [
    {
      "username": "u1",
      "encrypted_password": "<base64-aes-gcm-payload>",
      "role": "auditor",
      "created_at": "2026-03-13T10:20:30Z"
    }
  ]
}
```

## How to Run

From this folder:

```bash
go run .
```

Or build executable:

```bash
go build -o account-registry.exe .
./account-registry.exe
```

## Notes

- Plain text password is never written to file or printed in logs.
- Login does not compare raw passwords directly against stored values.
- File write permissions are restricted (`0600`) where supported.
- This is for assignment/demo usage. In production, keep encryption keys outside source code (for example, environment variables or a key vault).
