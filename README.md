# Task Workflow Automation System

Enterprise-grade task automation system built for Google Workspace, integrating Google Sheets, Google Tasks, Gmail, and Google Drive for seamless team collaboration.

## 🎯 Overview

This system automates task creation, delegation, monitoring, and follow-on task workflows within your Google Workspace. It provides a complete solution for managing group tasks with dependencies, automated reminders, and seamless integration with Google's productivity ecosystem.

Perfect for teams that need automated task workflows with conditional logic, email integration, and real-time collaboration.

---

## ✨ Key Features

### 1. **Task Creation & Management**
- Manual task entry through the Tasks sheet
- Automated task creation from emails
- Unique Task ID auto-generation (Row Number - 1)
- Priority levels (Low/Medium/High)

### 2. **Delegation & Assignment**
- Assign tasks to any team member via email
- Automatic sync with Google Tasks
- Track assignments and ownership
- Reassign tasks easily

### 3. **Google Tasks Integration**
- Bi-directional sync with Google Tasks
- Automatic task creation in assignee's task list
- Task completion syncs to Google Tasks
- Hidden GAS Task ID tracking

### 4. **Follow-on Task Templates**
- Configure task dependencies in the Workflow sheet
- Define prerequisite task → resolution → follow-on task mapping
- Set automatic due date offsets
- Support for multiple follow-on paths from one task

### 5. **Smart Resolution Selection**
- Dynamic dropdown menus based on task name
- Only show valid resolutions for each specific task
- Automatic validation setup
- Workflow-driven resolution options

### 6. **Auto Follow-on Creation**
- Triggered when task is marked complete
- Automatic calculation of new task due dates
- Instant follow-on task generation
- Syncs new tasks to Google Tasks

### 7. **Monitoring & Alerts**
- Daily overdue task alerts (8:00 AM)
- Email notifications with task details
- Link back to spreadsheet
- Priority-aware reporting

### 8. **Group Dashboard**
- Centralized task tracking
- Team-wide visibility
- Filter by assignee, priority, status
- One-click access to task documents

---

## 📊 System Architecture

### Spreadsheet Structure

#### **Tasks Sheet** (Main Data Log)
The user interface for all task operations.

| Column | Purpose | Type |
|--------|---------|------|
| Task ID | Unique identifier | Auto-generated |
| Task Name | Task description | Text |
| Assigned To | Delegate email | Email |
| Due Date | Task deadline | Date |
| Priority | Urgency level | Dropdown |
| Resolution | Task outcome | Dynamic Dropdown |
| Completed? | Completion status | Checkbox |
| Link/Document | Related files | Hyperlink |
| Remarks/Notes | Context & updates | Text |
| GAS Task ID | Google Tasks ID | Hidden |

#### **Workflow Sheet** (Configuration)
Maps task completion to follow-on actions.

| Column | Purpose |
|--------|---------|
| Prerequisite Task Name | Source task that triggers flow |
| Required Resolution | What outcome triggers this path |
| Follow-on Task Name | New task to create |
| Follow-on Assigned To | Who gets the new task (email) |
| Due Date Offset (Days) | Days from today for deadline |

#### **Settings Sheet** (Configuration)
Global system configuration.

| Cell | Value |
|------|-------|
| A1 | Overdue Alert Recipient Email |
| A2 | Project Drive Folder ID |
| A3 | Default Google Task List Name |

---

## 🔄 Workflow Automation

### Example Workflow

**Scenario:** Approval Request Process

1. **Initial Task Created:**
   - Task Name: "Approval Request"
   - Assigned To: manager@company.com
   - Due Date: Today + 2 days

2. **Workflow Rule Configured:**
   - Prerequisite: "Approval Request"
   - Required Resolution: "Approved"
   - Follow-on: "Send Confirmation"
   - Assigned To: admin@company.com
   - Offset: 1 day

3. **Automation Flow:**
   - Manager completes "Approval Request"
   - Selects Resolution: "Approved"
   - System automatically creates "Send Confirmation" task
   - New task assigned to admin@company.com
   - Due date: tomorrow

4. **Alternative Path:**
   - If Resolution is "Rejected"
   - Different follow-on task triggered (if configured)

---

## 📧 Email to Task System

### Setup
1. Create Gmail label: `Tasks-Inbound`
2. Configure Drive folder in Settings
3. Enable time-driven trigger (runs every 10 minutes)

### Usage
1. Receive email requiring action
2. Label email with `Tasks-Inbound` in Gmail
3. System automatically:
   - Saves email to Drive folder
   - Creates task in Tasks sheet
   - Creates corresponding Google Task
   - Marks email as read
4. Task includes email link and body content

### Email Processing
- Searches: `is:unread label:Tasks-Inbound`
- Extracts: Subject, Body, From, Attachments
- Saves as: `.eml` file to Drive
- Extracts assignee from email body or uses sender

---

## ⏰ Automated Monitoring

### Daily Overdue Alerts
- **Schedule:** 8:00 AM daily
- **Recipient:** Configured in Settings!A1
- **Content:** Lists all overdue tasks with details
- **Includes:** Task ID, Name, Assignee, Due Date, Priority
- **Action:** Link to spreadsheet for quick access

### Filtering Criteria
- Tasks where Due Date < TODAY
- Completed? = FALSE
- Sorted by due date

---

## 🎛️ System Functions

### Core Functions

#### 1. **onEdit** (Simple Trigger)
**Purpose:** Handle task completion and trigger follow-on tasks

**Trigger:** When Tasks!G (Completed?) checkbox is ticked

**Process:**
1. Check if task marked complete
2. Update Google Task status
3. Look up task name and resolution in Workflow sheet
4. Create follow-on tasks matching the workflow
5. Calculate new due dates
6. Create tasks in Google Tasks
7. Add timestamp to notes

#### 2. **processEmailToTask** (Time-Driven)
**Purpose:** Monitor Gmail and create tasks from emails

**Schedule:** Every 10 minutes

**Process:**
1. Search Gmail for `is:unread label:Tasks-Inbound`
2. Save each email to Google Drive
3. Extract subject, body, sender
4. Create task in Tasks sheet
5. Create corresponding Google Task
6. Mark email as read
7. Remove processing label

#### 3. **sendOverdueAlerts** (Time-Driven)
**Purpose:** Send daily notifications for overdue tasks

**Schedule:** 8:00 AM daily

**Process:**
1. Iterate through all tasks in Tasks sheet
2. Filter: Due Date < TODAY AND Completed = FALSE
3. Compile list with all task details
4. Format as HTML email
5. Send to recipient (Settings!A1)
6. Include link to spreadsheet

#### 4. **setupDynamicDropdowns** (On Open & Manual)
**Purpose:** Update Resolution dropdown based on task name

**Trigger:** When sheet is opened or new row created

**Process:**
1. Read task name from column B
2. Look up matching Workflow entries
3. Extract Required Resolution values
4. Create data validation rule
5. Apply to Resolution column (F)

---

## 🔧 Setup & Configuration

### Quick Start
1. Follow `SETUP_INSTRUCTIONS.md` for detailed setup
2. Create the four required sheets
3. Configure Settings sheet
4. Install and authorize the Apps Script code
5. Setup time-driven triggers
6. Configure Gmail label

### Requirements
- Google Workspace account
- Access to Google Sheets, Tasks, Gmail, Drive
- Google Apps Script permissions
- Tasks API, Gmail API, Drive API enabled

### Triggers Setup
Run once: `setupTriggers()`
- Creates email monitoring trigger (10 min interval)
- Creates overdue alert trigger (daily 8 AM)

---

## 📝 Usage Guidelines

### Task Creation

**Manual Entry:**
1. Go to Tasks sheet
2. Enter Task Name, Assigned To, Due Date, Priority
3. Leave Resolution empty initially (auto-populated)
4. System auto-generates Task ID

**From Email:**
1. Label email with "Tasks-Inbound"
2. Wait up to 10 minutes or run function manually
3. Task appears in Tasks sheet automatically

### Completing Tasks

1. Open Tasks sheet
2. Find the task
3. Select Resolution from dropdown (options based on task name)
4. Check "Completed?" checkbox
5. System automatically:
   - Marks Google Task as complete
   - Creates any configured follow-on tasks
   - Adds completion timestamp

### Setting Up Follow-on Tasks

1. Go to Workflow sheet
2. Create a new row
3. Enter:
   - Prerequisite Task Name: The task that must complete first
   - Required Resolution: What resolution triggers this path
   - Follow-on Task Name: Name of the new task
   - Follow-on Assigned To: Email of person who gets it
   - Due Date Offset: Days from today for deadline
4. Repeat for each follow-on path

### Dynamic Dropdowns

- Automatically updates when sheet is opened
- Can be manually refreshed: Menu → Task System → Setup Dynamic Dropdowns
- Only shows valid resolutions for each task
- Case-sensitive matching

---

## 🐛 Troubleshooting

### Common Issues

#### Tasks not syncing to Google Tasks
- Check Tasks API is enabled
- Verify assignee email is valid
- Check task list name in Settings matches user's list
- Re-authorize script permissions

#### Follow-on tasks not created
- Verify Workflow sheet has matching entries
- Check task name spelling exactly (case-sensitive)
- Verify Resolution matches exactly
- Check Apps Script execution log

#### Email to Task not working
- Verify Gmail label name is exactly "Tasks-Inbound"
- Check email is unread and has the label
- Verify Drive folder ID in Settings is correct
- Manually run `processEmailToTask` to test

#### Overdue alerts not sending
- Check recipient email in Settings!A1
- Verify trigger is scheduled (Check Triggers tab)
- Run `sendOverdueAlerts` manually to test
- Check MailApp permissions

#### Dynamic dropdown not updating
- Run menu option: "Setup Dynamic Dropdowns"
- Verify Workflow sheet has correct task names
- Check for typos in task names

### Debugging

**View Execution Logs:**
1. Apps Script editor → View → Execution log
2. Check for errors or warnings
3. Review trigger execution history

**Test Individual Functions:**
1. Select function in editor
2. Click "Run"
3. Check for errors
4. Review execution logs

**Manual Trigger Test:**
1. Edit a task's Completed? checkbox
2. Monitor execution log
3. Check Google Tasks for sync
4. Verify follow-on task creation

---

## 🔐 Security & Permissions

### Required Permissions
- View and manage spreadsheets (Sheet data access)
- Send email on your behalf (Overdue alerts)
- View and manage tasks (Google Tasks sync)
- View and manage files in Google Drive (Email storage)
- View and manage email messages (Gmail processing)

### Data Privacy
- All data stored in your Google Workspace
- No external servers involved
- Script runs within your Google account
- Share spreadsheet access controls flow

---

## 📈 Best Practices

### Task Organization
- Use consistent naming conventions
- Include context in Task Name
- Add relevant links to documents
- Keep notes updated

### Workflow Design
- Plan task dependencies carefully
- Keep resolution options specific
- Set realistic due date offsets
- Test workflows before production use

### Team Collaboration
- Share spreadsheet appropriately
- Use group email for alerts
- Maintain clear assignment ownership
- Document complex workflows

### Maintenance
- Review overdue tasks regularly
- Update Workflow rules as needed
- Clean up completed tasks periodically
- Backup spreadsheet data

---

## 🚀 Advanced Features

### Custom Task Lists
Modify `getTaskListForUser()` to use different task lists per user.

### Multiple Email Labels
Extend `processEmailToTask()` to support multiple labels for categorization.

### Custom Alert Schedules
Edit trigger schedule for different alert frequencies.

### Attachment Handling
Enhance email processing to extract and link attachments separately.

### Reminders
Add Google Tasks reminders via the Tasks API.

### Bulk Operations
Create functions for bulk task creation from CSV or form data.

---

## 📞 Support

For issues or questions:
1. Check `SETUP_INSTRUCTIONS.md` for setup help
2. Review execution logs for errors
3. Test individual functions manually
4. Verify all APIs are enabled
5. Check trigger configuration

---

## 📄 License

This project is provided as-is for use within Google Workspace environments.

---

**Version:** 1.0  
**Last Updated:** 2024  
**Google Apps Script Compatible**

