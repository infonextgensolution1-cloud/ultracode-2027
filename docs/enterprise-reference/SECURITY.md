# Security baseline and launch checklist

- [x] Credentials are never embedded in source code.
- [x] Admin pages require a session.
- [x] Admin APIs check authenticated user identity and role.
- [x] Password hashes use bcrypt.
- [x] Sessions use signed JWT cookies with a limited lifetime.
- [x] Public enquiry payload is validated with Zod and includes a honeypot field.
- [x] Image uploads are role-restricted, size-limited, format-inspected and re-encoded.
- [x] Media uploads default to draft, not published.
- [x] Document downloads resolve a database record and verify the path remains beneath the storage root.
- [x] Admin routes are disallowed in robots metadata.
- [ ] Add rate limiting and abuse monitoring to public enquiry and authentication endpoints.
- [ ] Add account lockout / throttling, password reset and MFA for privileged roles.
- [ ] Add upload malware scanning and document content validation.
- [ ] Add audit-log writes for all material changes and downloads.
- [ ] Add complete media approval and document upload workflows.
- [ ] Add automated database and file backups, plus a tested restore.
- [ ] Complete POPIA review, lawful-basis assessment, retention policy and privacy contact.
- [ ] Add dependency scanning, secret scanning and production security headers.
- [ ] Complete penetration testing and role-permission testing before launch.
- [ ] Rotate application, database and mail-service credentials exposed in the staging hosting configuration before production use.
- [ ] Verify invite links are single-use, expire, and cannot grant access to another customer's records.

This checklist is a development status record, not a security certification.
