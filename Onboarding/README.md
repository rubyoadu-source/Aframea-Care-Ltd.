# Aframea Care onboarding
Files: Code.gs (backend, database, PDF, email), Index.html (client form), Terms.html (appendices), Logo.html, Admin.html.

## Deploy
1. Open your existing project at script.google.com (keep a copy of it first).
2. Replace Code.gs. For each .html file, use + > HTML, give it the same name without ".html", and paste the contents.
3. Run `setup` once from the editor and approve the permissions (Sheets, Drive, email). This authorises the app; the database then creates itself if missing.
4. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone.
5. Client link: the /exec address. Admin: the same address + `?page=admin`, signed in as the deploying account.
6. Extra admins (same Google Workspace only): Project Settings > Script properties > ADMIN_EMAILS, comma separated.
The database is "Aframea Care - Agreements" and PDFs are in "Aframea Care - Agreement PDFs", both in your Drive. Keep them unshared.
A new "Agreements" tab is used. Your old "Submissions" tab is left untouched, and numbering starts at 00001.

## Test before real use (dummy data)
Submit; check email, PDF layout and reference. Try missing fields. Accept it. Authorise editing, resubmit, confirm -01 and that -00 remains. Open ?page=admin in a private window (must be refused). Try a phone. Submit from two devices at once.

## Troubleshooting
Changes not showing: Deploy > Manage deployments > New version. No email: check the Log tab and Google's daily quota. Access denied: use one signed-in Google account.

## Review with a qualified adviser
- Privacy notice: lawful basis, health (special category) data, your rights wording, retention, ICO details. Consent is now optional and separate from acknowledgement.
- Terms: the non-solicitation clause cites "4(b)"; the opening definition is garbled; check the £1,000 fee, interest and cancellation wording against consumer law.
- Authority and mental capacity when a representative signs.
Original legal wording has not been corrected.
