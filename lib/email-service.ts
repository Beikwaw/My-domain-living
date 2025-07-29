// Email service for sending notifications
export async function sendCompletionEmail(
  tenantEmail: string,
  tenantName: string,
  requestTitle: string,
  requestId: string,
) {
  try {
    // In a real application, you would use a service like SendGrid, Nodemailer, or similar
    // For now, we'll simulate the email sending

    const emailData = {
      to: tenantEmail,
      subject: "Your Request Has Been Completed",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #dc2626, #000000); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">RezTek Maintenance</h1>
            <p style="color: white; margin: 5px 0;">Just a Click Away</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #333;">Request Completed Successfully!</h2>
            
            <p>Dear <strong>${tenantName}</strong>,</p>
            
            <p>We are happy to inform you that your recent request titled "<strong>${requestTitle}</strong>" has been successfully completed.</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Request ID:</strong> ${requestId}</p>
              <p><strong>Request Title:</strong> ${requestTitle}</p>
              <p><strong>Status:</strong> Completed</p>
              <p><strong>Completed Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            
            <p>Thank you for your patience and for choosing our maintenance services.</p>
            
            <p>If you have any questions or need further assistance, please don't hesitate to contact us.</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>Best regards,<br>
              <strong>RezTek Maintenance Team</strong><br>
              Just a Click Away</p>
            </div>
          </div>
          
          <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
            <p>© 2024 RezTek. All rights reserved.</p>
            <p>Powered by RezTek Technology</p>
          </div>
        </div>
      `,
    }

    // Log the email for development purposes
    console.log("Email would be sent:", emailData)

    // In production, you would actually send the email here
    // Example with a hypothetical email service:
    // await emailService.send(emailData)

    return { success: true, message: "Email sent successfully" }
  } catch (error) {
    console.error("Error sending completion email:", error)
    return { success: false, message: "Failed to send email" }
  }
}

// Send request confirmation email to tenant
export async function sendRequestConfirmationEmail(
  tenantEmail: string,
  tenantName: string,
  requestTitle: string,
  requestId: string,
) {
  try {
    const emailData = {
      to: tenantEmail,
      subject: "Maintenance Request Received",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #dc2626, #000000); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">RezTek Maintenance</h1>
            <p style="color: white; margin: 5px 0;">Just a Click Away</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9;">
            <h2 style="color: #333;">Request Received Successfully!</h2>
            
            <p>Dear <strong>${tenantName}</strong>,</p>
            
            <p>Thank you for submitting your maintenance request. We have received your request and our team will review it shortly.</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Request ID:</strong> ${requestId}</p>
              <p><strong>Request Title:</strong> ${requestTitle}</p>
              <p><strong>Status:</strong> Pending</p>
              <p><strong>Submitted Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            
            <p>Please keep your Request ID for future reference. You will receive email updates as your request progresses.</p>
            
            <p>Our maintenance team will contact you if any additional information is needed.</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              <p>Best regards,<br>
              <strong>RezTek Maintenance Team</strong><br>
              Just a Click Away</p>
            </div>
          </div>
          
          <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
            <p>© 2024 RezTek. All rights reserved.</p>
            <p>Powered by RezTek Technology</p>
          </div>
        </div>
      `,
    }

    console.log("Confirmation email would be sent:", emailData)
    return { success: true, message: "Confirmation email sent successfully" }
  } catch (error) {
    console.error("Error sending confirmation email:", error)
    return { success: false, message: "Failed to send confirmation email" }
  }
}
