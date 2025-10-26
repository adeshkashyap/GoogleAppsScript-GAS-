# Task Workflow System - Setup Instructions

## Prerequisites

Before setting up the system, ensure you have:
- Access to Google Sheets
- Google Apps Script enabled
- Google Tasks API enabled
- Gmail API enabled
- Drive API enabled
- Administrator access to create the spreadsheet structure

## Step 1: Create the Google Spreadsheet

### Create a New Spreadsheet
1. Go to Google Drive
2. Click "New" → "Google Sheets" → "Blank spreadsheet"
3. Name it "Task Workflow System"

### Create the Four Required Sheets

#### Sheet 1: Tasks
Create a sheet named "Tasks" with the following columns:

| Column | Header Name | Data Type | Notes |
|--------|-------------|-----------|-------|
| A | Task ID | Auto-Generated | Will be populated automatically |
| B | Task Name | Text | User enters task description |
| C | Assigned To | Email Address | Valid email for Google Tasks sync |
| D | Due Date | Date | Task deadline |
| E | Priority | Dropdown | Options: Low, Medium, High |
| F | Resolution | Dropdown | Dynamic - auto-populated based on Task Name |
| G | Completed? | Checkbox | Check when task is done |
| H | Link/Document | Hyperlink | Google Drive link to related documents |
| I | Remarks/Notes | Text | Context and updates |
| J | GAS Task ID | Hidden/Text | Hidden column for Google Tasks integration |

**To create these columns:**
1. In row 1, enter the headers from A1 to I1
2. Format columns:
   - Column D (Due Date): Format → Number → Date
   - Column E (Priority): Data validation → List of items: Low, Medium, High
   - Column G (Completed?): Format as Checkbox
3. Hide Column J: Right-click column J → Hide column

#### Sheet 2: Workflow
Create a sheet named "Workflow" with these columns:

| Column | Header Name | Data Type | Notes |
|--------|-------------|-----------|-------|
| A | Prerequisite Task Name | Text | Task that must complete first |
| B | Required Resolution | Text | What Resolution triggers this flow |
| C | Follow-on Task Name | Text | Name of new task to create |
| D | Follow-on Assigned To (Email) | Email Address | Who gets the new task |
| E | Due Date Offset (Days) | Number | Days from today for new task deadline |

**Example Workflow row:**
```
Approval Request | Approved | Send Confirmation | manager@company.com | 1
```
This means: When "Approval Request" completes with Resolution "Approved", create task "Send Confirmation" for "manager@company.com" due in 1 day.

#### Sheet 3: Settings
Create a sheet named "Settings" with these values:

| Cell | Value | Purpose |
|------|-------|---------|
| A1 | `your-email@company.com` | Overdue Alert Recipient Email |
| A2 | `Drive-Folder-ID` | Project Drive Folder ID |
| A3 | `My Tasks` | Default Google Task List Name |

**To get the Drive Folder ID:**
1. Open the folder in Google Drive
2. Look at the URL: `https://drive.google.com/drive/folders/FOLDER_ID_HERE`
3. Copy the ID part and paste it in Settings!A2

#### Sheet 4: Read Me
Create a sheet named "Read Me" with user instructions (see README.md content).

---

## Step 2: Enable Google APIs

### Enable Required Services
1. Open the spreadsheet
2. Go to Extensions → Apps Script
3. Click on "Services" (left sidebar)
4. Add the following services:
   - **Tasks API** (Google Tasks)
   - **Gmail API**
   - **Drive API** (usually enabled by default)

### Enable Advanced Services
1. In the Apps Script editor
2. Click "+" next to "Services"
3. Search for and add:
   - Google Tasks API
   - Gmail API
4. Click "Add"

---

## Step 3: Install the Apps Script Code

1. In the Apps Script editor, delete any existing code
2. Copy the contents of `Code.gs` and paste into the editor
3. Save the project (Ctrl+S or Cmd+S)
4. Review the code for any errors

---

## Step 4: Authorize Permissions

### Grant Permissions
1. In Apps Script editor, click "Run" → "setupTriggers"
2. You'll be prompted to authorize the script
3. Click "Review Permissions"
4. Select your Google account
5. Click "Advanced" → "Go to [Project Name] (unsafe)"
6. Click "Allow" for each requested permission:
   - View and manage spreadsheets
   - Send email on your behalf
   - View and manage tasks
   - View and manage files in Google Drive
   - View and manage email messages

---

## Step 5: Setup Gmail Label

### Create "Tasks-Inbound" Label
1. Open Gmail
2. Click "Labels" in the left sidebar
3. Click "Create new label"
4. Name it: `Tasks-Inbound`
5. Click "Create"

**How to use:**
- Label any email with "Tasks-Inbound"
- The script will automatically create a task from that email
- The email will be saved to your Drive folder
- The email will be marked as read

---

## Step 6: Configure Triggers

### Time-Driven Triggers Setup
Run the `setupTriggers` function once:
1. In Apps Script editor
2. Select function `setupTriggers`
3. Click "Run"
4. Authorize if prompted

**Triggers created:**
- `processEmailToTask` - Runs every 10 minutes
- `sendOverdueAlerts` - Runs daily at 8:00 AM
- `onEdit` - Installable trigger (already set)

### Verify Triggers
1. In Apps Script editor, click "Triggers" (clock icon)
2. You should see:
   - processEmailToTask - Time-driven - Every 10 minutes
   - sendOverdueAlerts - Time-driven - Daily 8am
   - onEdit - From spreadsheet - On edit

---

## Step 7: Test the System

### Test 1: Manual Task Creation
1. Go to the "Tasks" sheet
2. Add a new row:
   - Task Name: "Test Task"
   - Assigned To: your email
   - Due Date: tomorrow
   - Priority: High
3. Click the Completed? checkbox
4. Check your Google Tasks - task should be created and marked complete

### Test 2: Email to Task
1. Send yourself an email
2. Add the label "Tasks-Inbound" to it in Gmail
3. Wait 10 minutes or run `processEmailToTask` manually
4. Check the Tasks sheet - new task should appear
5. Check your Drive folder - email file should be there
6. Check your Google Tasks - task should be synced

### Test 3: Follow-on Task
1. Create a Workflow entry:
   - Prerequisite: "Test Task"
   - Resolution: any resolution you want
   - Follow-on: "Follow-on Test"
   - Assigned To: your email
   - Offset: 1
2. In Tasks sheet, mark "Test Task" as completed with that Resolution
3. Check - a new follow-on task should be created

### Test 4: Overdue Alert
1. Create a task with Due Date = yesterday
2. Keep Completed? unchecked
3. Manually run `sendOverdueAlerts` function
4. Check the recipient email (Settings!A1) for the alert

---

## Troubleshooting

### Error: "Tasks API not enabled"
- Go to Apps Script editor
- Click "Services" → "+" → Search "Tasks API" → Add

### Error: "Permission denied"
- Re-authorize the script
- In Apps Script editor, Run → setupTriggers

### Email to Task not working
- Check Gmail label name is exactly "Tasks-Inbound"
- Check email is unread and labeled
- Check Drive folder ID is correct in Settings!A2

### Follow-on tasks not created
- Check Workflow sheet has matching entries
- Check Prerequisite Task Name matches exactly (case-sensitive)
- Check Required Resolution matches exactly

### Dynamic dropdown not updating
- Run `setupAllDynamicDropdowns` manually
- Check Workflow sheet has correct Task Name entries

---

## Maintenance

### Update Workflow Rules
- Edit the Workflow sheet as needed
- Add/remove rows to change automation rules

### Change Alert Schedule
- Edit triggers in Apps Script
- Click "Triggers" (clock icon) → Edit schedule

### Backup Data
- Use Google Drive backup
- File → Make a copy

---

## Support

For issues:
1. Check Apps Script execution log: View → Execution log
2. Enable detailed logging: Logger.log() output
3. Test individual functions manually

**Common Issues:**
- Syntax errors: Check Code.gs for typos
- API errors: Verify services enabled
- Data errors: Verify sheet structure matches specification

