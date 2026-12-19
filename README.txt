SEMJO19_Florist — readable CSV Items column

1. Open your GitHub repository.
2. Open admin.js and click Edit (pencil).
3. Find the existing block beginning:
   $("#export-orders").addEventListener("click", () => {
4. Replace that entire Export CSV click-handler block with the code in readable-items-export.js.
5. Commit changes.
6. Open the Admin Dashboard and press Ctrl+Shift+R.
7. Export a test CSV and open it in Excel.

Only replace the Export CSV handler. Keep the rest of admin.js unchanged.
This change only affects the downloaded CSV format; it does not modify orders in Supabase.
