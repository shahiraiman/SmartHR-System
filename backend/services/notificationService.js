const Notification = require('../models/Notification');

class NotificationService {
  static async createNotification(recipientId, title, message, type, relatedId = null) {
    try {
      const notification = new Notification({
        recipient: recipientId,
        title,
        message,
        type,
        relatedId
      });
      
      await notification.save();
      return notification;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  static async createLeaveNotification(leaveRequest, status, approverName) {
    const title = status === 'approved' ? 'Leave Request Approved' : 'Leave Request Rejected';
    const message = `Your ${leaveRequest.leaveType} leave request from ${new Date(leaveRequest.startDate).toLocaleDateString()} to ${new Date(leaveRequest.endDate).toLocaleDateString()} has been ${status} by ${approverName}.`;
    const type = status === 'approved' ? 'leave_approved' : 'leave_rejected';
    
    return await this.createNotification(
      leaveRequest.employee,
      title,
      message,
      type,
      leaveRequest._id
    );
  }

  static async createExpenseNotification(expenseRequest, status, approverName) {
    const title = status === 'approved' ? 'Expense Claim Approved' : 'Expense Claim Rejected';
    const message = `Your ${expenseRequest.category} expense claim of $${expenseRequest.amount} has been ${status} by ${approverName}.`;
    const type = status === 'approved' ? 'expense_approved' : 'expense_rejected';
    
    return await this.createNotification(
      expenseRequest.employee,
      title,
      message,
      type,
      expenseRequest._id
    );
  }
}

module.exports = NotificationService;