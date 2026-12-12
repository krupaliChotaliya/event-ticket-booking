import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def deliver(to: str, subject: str, body: str) -> None:
    """Send an email through SMTP. Without SMTP settings, print it so it can be read in development."""
    if not settings.smtp_host:
        print(f"\n--- EMAIL to {to} ---\nSubject: {subject}\n\n{body}\n---", flush=True)
        return

    message = EmailMessage()
    message["From"] = settings.email_from
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(message)


def send_email(to: str, subject: str, body: str) -> None:
    """Deliver an email; a mail-server problem is logged, not raised, so it cannot break a request."""
    try:
        deliver(to, subject, body)
    except Exception as error:
        logger.error("Could not send email to %s: %s", to, error)
