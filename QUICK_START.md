# Task Workflow System - Quick Start Guide

## ⚡ 5-Minute Setup

### Step 1: Create Google Spreadsheet (2 minutes)

1. **Create New Sheet:**
   - Go to Google Drive → New → Google Sheets
   - Name it: `Task Workflow System`

2. **Add Four Sheets:**
   - Click "+" to add new sheets
   - Rename them: `Tasks`, `Workflow`, `Settings`, `Read Me`

### Step 2: Setup Tasks Sheet (1 minute)

In the **Tasks** sheet, type these headers in Row 1:

| A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|
| Task ID | Task Name | Assigned To | Due Date | Priority | Resolution | Completed? | Link/Document | Remarks/Notes | GAS Task ID |

**Format columns:**
- Column D: Right-click → Format → Date
- Column E: Select range → Data → Data validation → List of items: `Low, Medium, High`
- Column G: Select range → Insert → Checkbox
- Column J: Right-click → Hide column

### Step 3: Setup Workflow Sheet (1 minute)

In the **Workflow** sheet, type these headers in Row 1:

| A | B | C | D | E |
|---|---|---|---|---|
| Prerequisite Task Name | Required Resolution | Follow-on Task Name | Follow-on Assigned To (Email) | Due Date Offset (Days) |

**Example row (copy to Row 2):**
```
Test Task | Complete | Follow-on Test | your-email@gmail.com | 1
```

### Step 4: Setup Settings Sheet (30 seconds)

In the **Settings** sheet, type these values:

| Cell | Value |
|------|-------|
| A1 | your-email@gmail.com |
| A2 | [Get from Drive folder] |
| A3 | My Tasks |

**To get A2 value:**
1. Create a folder in Google Drive (name: "Task Emails")
2. Right-click → Share → Anyone with link
3. Click the folder → Look at URL
4. Copy the folder ID (long string after `/folders/`)
5. Paste in Settings!A2

### Step 5: Install Apps Script Code (2 minutes)

1. **Open Apps Script:**
   - In spreadsheet: Extensions → Apps Script
   - Delete any existing code

2. **Paste Code:**
   - Copy contents of `Code.gs`
   - Paste into Apps Script editor
   - Click Save (floppy disk icon)

3. **Enable APIs:**
   - Click "Services" (left sidebar)
   - Click "+" → Search "Tasks API" → Add
   - Click "+" → Search "Gmail API" → Add

4. **Run Setup:**
   - In Apps Script, select function `setupTriggers`
   - Click Run ▶️
   - Click "Review Permissions"
   - Click "Advanced" → "Go to project (unsafe)"
   - Click "Allow" for all permissions

### Step 6: Setup Gmail Label (30 seconds)

1. Open Gmail
2. Create new label: `Tasks-Inbound`
3. Label test email → Wait 10 minutes → Check Tasks sheet

---

## 🎯 Your First Task

### Test Manual Task Creation

1. Go to **Tasks** sheet
2. Add data in Row 2:
   - Task Name: `Test My First Task`
   - Assigned To: `your-email@gmail.com`
   - Due Date: `Tomorrow`
   - Priority: `High`

3. Click **Completed?** checkbox (column G)
4. Check your Google Tasks app → Task should be created and marked complete!

### Test Follow-on Task

1. In **Workflow** sheet, add a row:
   - Prerequisite: `Test My First Task`
   - Required Resolution: `Complete`
   - Follow-on: `Second Task`
   - Assigned To: `your-email@gmail.com`
   - Offset: `1`

2. In **Tasks** sheet, mark `Test My First Task` complete
3. Watch → A new task "Second Task" should appear automatically!

---

## ✅ Verification Checklist

- [ ] Spreadsheet has 4 sheets: Tasks, Workflow, Settings, Read Me
- [ ] Tasks sheet has all 10 columns (9 visible + 1 hidden)
- [ ] Workflow sheet has 5 columns with example data
- [ ] Settings sheet has 3 values filled
- [ ] Apps Script code installed and saved
- [ ] Tasks API and Gmail API enabled
- [ ] Triggers setup (run setupTriggers function)
- [ ] Permissions granted
- [ ] Gmail label "Tasks-Inbound" created
- [ ] Test task created and checked
- [ ] Google Tasks sync working
- [ ] Follow-on task created automatically

---

## 🚨 Common Issues

**"Tasks API not enabled"**
→ Click Services → Add Tasks API → Add

**"Permission denied"**
→ Run `setupTriggers` function → Authorize

**"Follow-on task not created"**
→ Check Workflow sheet has exact match (case-sensitive)

**"Email not creating task"**
→ Check label is exactly "Tasks-Inbound"
→ Check email is unread
→ Wait 10 minutes or run `processEmailToTask` manually

---

## 📚 Next Steps

- Read `README.md` for full documentation
- Review `SETUP_INSTRUCTIONS.md` for detailed setup
- Configure your workflow rules in Workflow sheet
- Customize overdue alert schedule in Triggers tab
- Test all four core functions

---

**🎉 You're ready to use the Automated Group Task System!**

