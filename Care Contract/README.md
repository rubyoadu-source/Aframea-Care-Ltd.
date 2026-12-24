# Aframea Care — Online Care Contract

A responsive, multi-step Google Apps Script web app adaptation of the supplied 20-page **Care Contract, Terms and Condition**. The interface uses the Aframea logo and the navy / teal / purple palette sampled from the supplied artwork and contract.

## Files

- `Code.gs` — Google Apps Script server functions; creates a private Google Sheet and records completed submissions.
- `Index.html` — responsive client form, all contract text, guided sections, visit schedule, consent checkboxes and typed-signature fields.
- `appsscript.json` — Apps Script manifest.
- `logo.png` — extracted and optimised Aframea logo.
- `.clasp.json.example` — optional clasp project configuration template.

## What the form captures

1. Service user details and the complete privacy statement, including consent and representative / manager sign-off.
2. Confirmation of instructions: service and invoice addresses, services instructed, invoice frequency, weekly visit schedule, total, commencement / stop dates, 14-day cancellation acknowledgement and signatory details.
3. Confirmation of receipt of the customer guide, welcome pack and price list.
4. The definitions and all 17 numbered Terms and Conditions clauses, plus the Live-In Care Workers and Fees and Invoices provisions.
5. Ordered / received date, name, address and typed signature, plus final acknowledgement.

The online form uses typed-name signatures. It does not collect handwritten, drawn or biometric signatures. It does not generate a PDF or email a copy to the service user. Submissions are stored in a Google Sheet owned by the deploying Google account. An optional internal notification email can be configured in `Code.gs`.

## Deploy using Google Apps Script

### 1. Create the Apps Script project

1. Sign in to the Google account that should own the care-contract records.
2. Open [Google Apps Script](https://script.google.com/).
3. Create a **New project** and name it `Aframea Care Contract`.
4. Replace the default `Code.gs` content with the supplied `Code.gs`.
5. Add an HTML file named exactly `Index` (Apps Script will show it as `Index.html`) and paste the supplied `Index.html`.
6. Open **Project Settings** and enable `Show "appsscript.json" manifest file in editor`; replace its contents with the supplied manifest if required.

### 2. Create the private submissions sheet

1. In the Apps Script editor, select the `setup` function.
2. Click **Run** and approve the requested Google Sheets permissions.
3. Open **Execution log**. Copy the spreadsheet URL logged by `setup()`.
4. Keep that spreadsheet private and share it only with authorised staff who need access to contract records.

The spreadsheet ID is stored in Script Properties. Do not put it in the HTML or expose it in the public repository.

### 3. Configure notifications (optional)

In `Code.gs`, set `NOTIFICATION_EMAIL` to the authorised business inbox that should receive a notification when a contract is submitted. Leave it blank to disable notifications. Save and run a deployment test after changing it.

### 4. Deploy the web app

1. Select **Deploy → New deployment**.
2. Select the type **Web app**.
3. Set **Execute as** to **Me** (the account that owns the spreadsheet).
4. Choose the access level appropriate to your service-user onboarding process. If clients need to complete it without signing in, select **Anyone**. This makes the form publicly reachable; do not make the spreadsheet public.
5. Click **Deploy**, authorise the app if prompted, and copy the Web app URL.
6. Open the URL in a private/incognito browser window and complete a test submission. Confirm that the test row appears in the private spreadsheet.
7. Delete the test row or label it as a test before going live.

After editing the code, create a new deployment version (Deploy → Manage deployments → Edit → New version).

## Optional GitHub / clasp workflow

The repository contains the source files. To push them to Apps Script using `clasp`:

1. Install Node.js, then install clasp: `npm install -g @google/clasp`.
2. Sign in: `clasp login`.
3. Create a new Apps Script project in the Apps Script website and copy its Script ID from **Project Settings**.
4. Copy `.clasp.json.example` to `.clasp.json` and replace `YOUR_SCRIPT_ID` with that Script ID.
5. From this folder run `clasp push`.
6. Deploy or update the web app in the Apps Script UI as described above.

Do not commit `.clasp.json` if it contains a live Script ID unless you intend to publish it. Do not commit client records, exported submissions, spreadsheet IDs, credentials or OAuth tokens.

## Important review items before production

This is a faithful digital-form adaptation, not a legal review or certification. The supplied source contract contains historical / inconsistent details that have deliberately **not** been silently rewritten:

- The Terms and Conditions introduction and the Notices clause name **Danielle & Daisy Care Ltd**, rather than Aframea Care Ltd.
- The Notices clause contains Danielle & Daisy email, website and landline details.
- The welcome letter includes the contact number `00000000`.
- The source text gives a one-month notice for some charge changes in the Fees and Invoices section, but 28 days in the Variations section.
- The source refers to **Appendix 1** for a cancellation notice, but no Appendix 1 was present in the supplied 20-page document.
- Some numbering / cross-references in the supplied contract are inconsistent (including the non-solicitation reference to clause 4(b)).

Please have the current contract owner / appropriate legal adviser confirm the correct legal entity, registered / service address, contact details, payment and cancellation terms, data-protection wording, and signature method before publishing this form to clients. The online version preserves the source wording so that these points remain visible for review.

## Privacy and security notes

The form collects personal and potentially sensitive care-related information. This starter implementation stores submitted fields in a private Google Sheet and optionally sends a minimal notification email. Apply least-privilege access, multi-factor authentication, appropriate retention and deletion procedures, staff training, and your organisation's data-protection controls. Do not use a public or shared-with-everyone spreadsheet. Review the lawful basis, privacy notice, retention policy, access controls and any required data-protection impact assessment before live use.

The form is not a replacement for your care planning, assessment, safeguarding, complaints or record-keeping systems. It does not validate care eligibility or capacity, and it does not replace any required witness / representative process.
