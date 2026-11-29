# CareFlow local evaluation

CareFlow runs a React desktop workspace and FastAPI on one local address. The API saves changes in SQLite. This edition supports one shared ward with fictional patient records. All signed-in staff can view the ward. Administrators can create staff accounts and remove patients. Some write actions are restricted by role.

## Windows setup

1. Install 64-bit Python 3.12 with the Python launcher. Extract the whole ZIP into a writable folder.
2. Open the folder containing `start_careflow.py` in VS Code. Open **Terminal → New Terminal**.
3. Run `py -3.12 start_careflow.py`. The first launch downloads Python dependencies, creates a private virtual environment, creates the database and seeds fictional records. Keep this terminal open.
4. Open a second terminal and run `py -3.12 start_careflow.py --accounts`. Copy the email and password for one role and select that role at login. These credentials are unique to your local installation. Keep the output private.
5. Open **http://127.0.0.1:8000**. To stop, press Ctrl+C in the server terminal. Use the same startup command next time.

The ZIP includes a built frontend. Node.js and npm are needed only when editing React. After a frontend change run `npm.cmd ci` once and `npm.cmd run build`, then refresh. For hot reload, leave the backend running and use `npm.cmd run dev` in a second terminal. Vite proxies API requests to port 8000.

## Try a shift handover

Sign in as Admin, open Shift handover, and add a task for a fictional patient. Pick the nurse account as recipient, enter a due time and save. Open a private browser window, sign in as Nurse, select Assigned to me, and acknowledge. Reload the Admin window to see the receipt. Leaving the page open also refreshes the ward every 30 seconds.

## Your database and backups

Windows stores the database at `%LOCALAPPDATA%\CareFlow\careflow.db`. To open its folder, press Win+R, enter `%LOCALAPPDATA%\CareFlow` and press Enter. Restarting the app or extracting a newer ZIP does not erase this file. The launcher saves installation-specific secrets in `local-settings.json` in that same directory.

Run `py -3.12 start_careflow.py --backup` to make a timestamped, integrity-checked snapshot under `backups`. For recovery, stop the server, preserve a copy of the current data directory, then copy the chosen backup into the data directory under the name `careflow.db`. On a new PC restore the matching `local-settings.json` too. Store copies securely and separately from the laptop.

## Evaluation boundary

Use fictional patient information. This is a single-machine, single-ward pilot build. A live hospital rollout needs patient- and ward-level authorization, complete access/change auditing, a reviewed backup and recovery process, managed accounts, secure hosting, and site-specific validation. The experimental AI features have no clinical validation. Emergency records are tracked in the workspace; they do not page clinical staff.

## Developer checks

From the frontend root run `npm.cmd run lint` and `npm.cmd run build`. With backend dependencies installed, run `python -m pytest` inside `careflow-ai-backend`. Tests use a disposable database. The local API explorer is available at `http://127.0.0.1:8000/docs`.
