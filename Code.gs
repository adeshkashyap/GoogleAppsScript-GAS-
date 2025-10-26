/**
 * Automated Group Task System - Google Apps Script
 * 
 * This script implements a complete task management system within Google Sheets,
 * integrating with Google Tasks, Gmail, and Google Drive for automated workflows.
 * 
 * Core Functions:
 * 1. onEdit - Handles task completion and creates follow-on tasks
 * 2. processEmailToTask - Time-driven: Monitors Gmail for new task emails
 * 3. sendOverdueAlerts - Time-driven: Daily overdue task notifications
 * 4. setupDynamicDropdowns - Updates Resolution dropdown based on task name
 */

// ==================== GLOBAL CONFIGURATION ====================

/**
 * Settings Sheet Reference
 */
function getSettingsSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
}

function getTasksSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Tasks');
}

function getWorkflowSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Workflow');
}

/**
 * Get configuration from Settings sheet
 */
function getConfig() {
  const settingsSheet = getSettingsSheet();
  if (!settingsSheet) {
    throw new Error('Settings sheet not found. Please create a "Settings" sheet.');
  }
  
  return {
    overdueAlertRecipient: settingsSheet.getRange('A1').getValue(),
    projectDriveFolderId: settingsSheet.getRange('A2').getValue(),
    defaultTaskListName: settingsSheet.getRange('A3').getValue()
  };
}

// ==================== FUNCTION 1: TASK COMPLETION HANDLER ====================

/**
 * onEdit Trigger - Handles task completion and follow-on task creation
 * 
 * Trigger Conditions:
 * - Only runs when Tasks!G (Completed?) column is changed to TRUE
 * 
 * Process:
 * 1. Check if completion box is ticked
 * 2. Mark task complete in Google Tasks
 * 3. Look up workflow rules
 * 4. Create follow-on tasks based on resolution
 */
function onEdit(e) {
  const sheet = e.source.getActiveSheet();
  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();
  
  // Only process if editing the "Tasks" sheet and the "Completed?" column (G = 7)
  if (sheet.getName() !== 'Tasks') return;
  if (col !== 7) return; // Column G (Completed?)
  
  const tasksSheet = getTasksSheet();
  const completed = range.getValue();
  
  // Only proceed if task was marked as completed (TRUE)
  if (completed === true || completed === 'TRUE') {
    processTaskCompletion(row, tasksSheet);
  }
}

/**
 * Process completed task and create follow-on tasks
 */
function processTaskCompletion(row, tasksSheet) {
  try {
    // Get task data
    const taskName = tasksSheet.getRange(row, 2).getValue(); // Column B
    const assignedTo = tasksSheet.getRange(row, 3).getValue(); // Column C
    const resolution = tasksSheet.getRange(row, 6).getValue(); // Column F (Resolution)
    const gasTaskId = tasksSheet.getRange(row, 10).getValue(); // Column J (GAS Task ID)
    
    // Update Google Task to completed
    if (gasTaskId) {
      try {
        const taskList = getTaskListForUser(assignedTo);
        if (taskList && gasTaskId) {
          Tasks.Tasks.patch(
            { status: 'completed' },
            taskList.id,
            gasTaskId
          );
        }
      } catch (error) {
        Logger.log('Error updating Google Task: ' + error);
        // Continue with follow-on task creation even if GTasks update fails
      }
    }
    
    // Look up follow-on tasks in Workflow sheet
    const workflowSheet = getWorkflowSheet();
    if (!workflowSheet) return;
    
    const workflowData = workflowSheet.getDataRange().getValues();
    
    // Find matching workflow rules
    for (let i = 1; i < workflowData.length; i++) {
      const [prerequisiteTask, requiredResolution, followOnTaskName, 
             followOnAssignedTo, dueDateOffset] = workflowData[i];
      
      // Check if this workflow rule applies
      if (prerequisiteTask === taskName && requiredResolution === resolution) {
        createFollowOnTask(followOnTaskName, followOnAssignedTo, dueDateOffset);
      }
    }
    
    // Add completion note
    const currentNotes = tasksSheet.getRange(row, 9).getValue(); // Column I (Remarks/Notes)
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const newNote = currentNotes ? 
      currentNotes + ' | Completed: ' + timestamp : 
      'Completed: ' + timestamp;
    tasksSheet.getRange(row, 9).setValue(newNote);
    
  } catch (error) {
    Logger.log('Error processing task completion: ' + error);
    SpreadsheetApp.getUi().alert('Error processing task completion: ' + error);
  }
}

/**
 * Create a new follow-on task in the Tasks sheet and Google Tasks
 */
function createFollowOnTask(taskName, assignedTo, dueDateOffset) {
  try {
    const tasksSheet = getTasksSheet();
    const row = tasksSheet.getLastRow() + 1;
    
    // Calculate due date
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + dueDateOffset);
    
    // Generate Task ID (Row Number - 1)
    const taskId = row - 1;
    
    // Insert new row and populate data
    tasksSheet.insertRowAfter(tasksSheet.getLastRow());
    
    tasksSheet.getRange(row, 1).setValue(taskId); // Task ID
    tasksSheet.getRange(row, 2).setValue(taskName); // Task Name
    tasksSheet.getRange(row, 3).setValue(assignedTo); // Assigned To
    tasksSheet.getRange(row, 4).setValue(dueDate); // Due Date
    
    // Update Notes with origin information
    const notes = 'Auto-generated follow-on task';
    tasksSheet.getRange(row, 9).setValue(notes); // Remarks/Notes
    
    // Create task in Google Tasks
    try {
      const taskList = getTaskListForUser(assignedTo);
      if (taskList) {
        const gtask = Tasks.Tasks.insert({
          title: taskName,
          due: new Date(dueDate.getTime()).toISOString(),
          status: 'needsAction'
        }, taskList.id);
        
        // Save Google Task ID to column J (hidden)
        tasksSheet.getRange(row, 10).setValue(gtask.id);
      }
    } catch (error) {
      Logger.log('Error creating Google Task: ' + error);
      // Continue anyway
    }
    
    // Trigger dynamic dropdown setup for new row
    setupDynamicDropdownForRow(row);
    
    // Add note about auto-generation
    const existingNotes = tasksSheet.getRange(row, 9).getValue();
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    tasksSheet.getRange(row, 9).setValue(
      existingNotes + ' (Created: ' + timestamp + ')'
    );
    
  } catch (error) {
    Logger.log('Error creating follow-on task: ' + error);
  }
}

// ==================== FUNCTION 2: EMAIL TO TASK INTAKE ====================

/**
 * Time-Driven Trigger - Monitors Gmail for new task emails
 * 
 * Runs: Every 5-15 minutes (configure in Triggers)
 * 
 * Process:
 * 1. Search Gmail for unread emails with label "Tasks-Inbound"
 * 2. Save email to Google Drive
 * 3. Get shared link
 * 4. Create task in Tasks sheet
 * 5. Create corresponding Google Task
 * 6. Mark email as read
 */
function processEmailToTask() {
  try {
    // Search for unread emails with the "Tasks-Inbound" label
    const threads = GmailApp.search('is:unread label:Tasks-Inbound', 0, 50);
    
    if (threads.length === 0) return;
    
    const config = getConfig();
    
    // Process each email
    threads.forEach(thread => {
      const messages = thread.getMessages();
      
      messages.forEach(message => {
        try {
          // Save email to Drive
          const driveFile = saveEmailToDrive(message, config.projectDriveFolderId);
          
          if (driveFile) {
            // Get shared link
            const sharedLink = driveFile.getUrl();
            
            // Create task in Tasks sheet
            createTaskFromEmail(message, sharedLink);
            
            // Mark email as read
            message.markRead();
            
            // Remove the label to avoid reprocessing
            GmailApp.unmarkThreadAsUnread(thread);
            
          }
        } catch (error) {
          Logger.log('Error processing email: ' + error);
        }
      });
    });
    
  } catch (error) {
    Logger.log('Error in processEmailToTask: ' + error);
  }
}

/**
 * Save email to Google Drive as .eml file
 */
function saveEmailToDrive(message, folderId) {
  try {
    const folder = DriveApp.getFolderById(folderId);
    
    // Create filename with timestamp
    const subject = message.getSubject() || 'No Subject';
    const date = Utilities.formatDate(message.getDate(), Session.getScriptTimeZone(), 'yyyy-MM-dd_HHmmss');
    const filename = date + '_' + subject.substring(0, 50) + '.eml';
    
    // Get raw email content
    const rawContent = message.getRawContent();
    const blob = Utilities.newBlob(rawContent, 'message/rfc822', filename);
    
    // Upload to Drive
    const file = folder.createFile(blob);
    
    // Ensure file is shareable
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return file;
  } catch (error) {
    Logger.log('Error saving email to Drive: ' + error);
    return null;
  }
}

/**
 * Create a task from email in the Tasks sheet
 */
function createTaskFromEmail(message, driveLink) {
  try {
    const tasksSheet = getTasksSheet();
    const row = tasksSheet.getLastRow() + 1;
    
    // Get email data
    const subject = message.getSubject();
    const body = message.getPlainBody();
    const from = message.getFrom();
    
    // Generate Task ID
    const taskId = row - 1;
    
    // Extract assigned email from message (could be in body or from)
    const assignedTo = extractEmailFromMessage(message);
    
    // Insert new row
    tasksSheet.insertRowAfter(tasksSheet.getLastRow());
    
    // Populate task data
    tasksSheet.getRange(row, 1).setValue(taskId); // Task ID
    tasksSheet.getRange(row, 2).setValue(subject); // Task Name
    tasksSheet.getRange(row, 3).setValue(assignedTo); // Assigned To
    tasksSheet.getRange(row, 4).setValue(new Date()); // Due Date (set to today, user can update)
    tasksSheet.getRange(row, 8).setValue(driveLink); // Link/Document
    tasksSheet.getRange(row, 9).setValue(body.substring(0, 500)); // Remarks/Notes (first 500 chars)
    
    // Create corresponding Google Task
    try {
      const taskList = getTaskListForUser(assignedTo);
      if (taskList) {
        const gtask = Tasks.Tasks.insert({
          title: subject,
          notes: 'Email: ' + from,
          status: 'needsAction',
          links: [{
            type: 'email',
            link: driveLink
          }]
        }, taskList.id);
        
        // Save Google Task ID
        tasksSheet.getRange(row, 10).setValue(gtask.id);
      }
    } catch (error) {
      Logger.log('Error creating Google Task from email: ' + error);
    }
    
    // Add note about email origin
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const existingNotes = tasksSheet.getRange(row, 9).getValue();
    tasksSheet.getRange(row, 9).setValue(
      existingNotes + ' (Created from email: ' + timestamp + ')'
    );
    
    // Setup dynamic dropdown
    setupDynamicDropdownForRow(row);
    
  } catch (error) {
    Logger.log('Error creating task from email: ' + error);
  }
}

/**
 * Extract assignee email from message
 * Try to find email in body or use default
 */
function extractEmailFromMessage(message) {
  const body = message.getPlainBody();
  
  // Look for patterns like "assign to: email@example.com"
  const emailPattern = /assign(?:ed)?\s+to:?\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
  const match = body.match(emailPattern);
  
  if (match && match[1]) {
    return match[1];
  }
  
  // Fallback: use sender's email
  return Session.getEffectiveUser().getEmail();
}

// ==================== FUNCTION 3: OVERDUE TASK ALERTS ====================

/**
 * Time-Driven Trigger - Sends daily overdue task alerts
 * 
 * Runs: Daily at 8:00 AM (configure in Triggers)
 * 
 * Process:
 * 1. Iterate through all tasks in Tasks sheet
 * 2. Find tasks where Due Date < TODAY and Completed = FALSE
 * 3. Compile list of overdue tasks
 * 4. Send formatted email alert
 */
function sendOverdueAlerts() {
  try {
    const tasksSheet = getTasksSheet();
    if (!tasksSheet) return;
    
    const data = tasksSheet.getDataRange().getValues();
    const overdueTasks = [];
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Start from row 2 (skip header row 1)
    for (let i = 1; i < data.length; i++) {
      const [taskId, taskName, assignedTo, dueDate, priority, resolution, completed] = data[i];
      
      // Skip if completed
      if (completed === true || completed === 'TRUE') continue;
      
      // Check if due date is in the past
      if (dueDate instanceof Date) {
        const dueDateOnly = new Date(dueDate);
        dueDateOnly.setHours(0, 0, 0, 0);
        
        if (dueDateOnly < today) {
          overdueTasks.push({
            taskId: taskId,
            taskName: taskName,
            assignedTo: assignedTo,
            dueDate: dueDate,
            priority: priority
          });
        }
      }
    }
    
    // Send alert if there are overdue tasks
    if (overdueTasks.length > 0) {
      const config = getConfig();
      const emailBody = formatOverdueTasksEmail(overdueTasks);
      
      MailApp.sendEmail({
        to: config.overdueAlertRecipient,
        subject: 'Daily Overdue Tasks Alert - ' + overdueTasks.length + ' Task(s)',
        htmlBody: emailBody,
        noReply: true
      });
    }
    
  } catch (error) {
    Logger.log('Error sending overdue alerts: ' + error);
  }
}

/**
 * Format overdue tasks for email
 */
function formatOverdueTasksEmail(overdueTasks) {
  const spreadsheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  
  let html = '<h2>Daily Overdue Tasks Alert</h2>';
  html += '<p>The following tasks are overdue:</p>';
  html += '<table border="1" cellpadding="5" style="border-collapse: collapse;">';
  html += '<tr><th>Task ID</th><th>Task Name</th><th>Assigned To</th><th>Due Date</th><th>Priority</th></tr>';
  
  overdueTasks.forEach(task => {
    const dueDateStr = task.dueDate instanceof Date ? 
      Utilities.formatDate(task.dueDate, Session.getScriptTimeZone(), 'yyyy-MM-dd') : 
      task.dueDate;
    
    html += '<tr>';
    html += '<td>' + task.taskId + '</td>';
    html += '<td>' + task.taskName + '</td>';
    html += '<td>' + task.assignedTo + '</td>';
    html += '<td>' + dueDateStr + '</td>';
    html += '<td>' + (task.priority || 'N/A') + '</td>';
    html += '</tr>';
  });
  
  html += '</table>';
  html += '<p><a href="' + spreadsheetUrl + '">View Tasks Sheet</a></p>';
  
  return html;
}

// ==================== FUNCTION 4: DYNAMIC DROPDOWN MANAGEMENT ====================

/**
 * Setup dynamic dropdown for a specific row
 * Called when new task is created
 */
function setupDynamicDropdownForRow(row) {
  try {
    const tasksSheet = getTasksSheet();
    const workflowSheet = getWorkflowSheet();
    
    if (!workflowSheet) return;
    
    // Get the task name from column B
    const taskName = tasksSheet.getRange(row, 2).getValue();
    
    if (!taskName) return;
    
    // Look up all resolutions for this task in Workflow sheet
    const workflowData = workflowSheet.getDataRange().getValues();
    const validResolutions = [];
    
    for (let i = 1; i < workflowData.length; i++) {
      const [prerequisiteTask, requiredResolution] = workflowData[i];
      
      if (prerequisiteTask === taskName) {
        if (validResolutions.indexOf(requiredResolution) === -1) {
          validResolutions.push(requiredResolution);
        }
      }
    }
    
    // Apply validation to Resolution column (F = column 6)
    if (validResolutions.length > 0) {
      const validation = SpreadsheetApp.newDataValidation()
        .requireValueInList(validResolutions, true)
        .setAllowInvalid(false)
        .build();
      
      tasksSheet.getRange(row, 6).setDataValidation(validation);
    }
    
  } catch (error) {
    Logger.log('Error setting up dynamic dropdown: ' + error);
  }
}

/**
 * Setup dynamic dropdowns for all existing tasks
 * Run once after setup or manually
 */
function setupAllDynamicDropdowns() {
  try {
    const tasksSheet = getTasksSheet();
    const lastRow = tasksSheet.getLastRow();
    
    // Start from row 2 (skip header)
    for (let i = 2; i <= lastRow; i++) {
      setupDynamicDropdownForRow(i);
    }
    
  } catch (error) {
    Logger.log('Error setting up all dynamic dropdowns: ' + error);
  }
}

/**
 * onOpen - Setup dynamic dropdowns when sheet is opened
 */
function onOpen() {
  try {
    // Add custom menu (optional)
    SpreadsheetApp.getUi()
      .createMenu('Task System')
      .addItem('Setup Dynamic Dropdowns', 'setupAllDynamicDropdowns')
      .addItem('Send Test Overdue Alert', 'sendOverdueAlerts')
      .addToUi();
    
    // Setup dropdowns for existing tasks
    setupAllDynamicDropdowns();
  } catch (error) {
    Logger.log('Error in onOpen: ' + error);
  }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Get Google Task List for a user
 */
function getTaskListForUser(email) {
  try {
    const config = getConfig();
    const taskLists = Tasks.Tasklists.list();
    
    // Find the matching task list
    for (const list of taskLists.items) {
      if (list.title === config.defaultTaskListName) {
        return list;
      }
    }
    
    // If not found, create it
    return Tasks.Tasklists.insert({
      title: config.defaultTaskListName
    });
    
  } catch (error) {
    Logger.log('Error getting task list: ' + error);
    return null;
  }
}

/**
 * Setup all triggers
 * Run this once after installing the script
 */
function setupTriggers() {
  // Remove existing triggers
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => ScriptApp.deleteTrigger(trigger));
  
  // Email to Task trigger - runs every 10 minutes
  ScriptApp.newTrigger('processEmailToTask')
    .timeBased()
    .everyMinutes(10)
    .create();
  
  // Overdue alert trigger - runs daily at 8 AM
  ScriptApp.newTrigger('sendOverdueAlerts')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();
  
  Logger.log('Triggers setup complete!');
}

