import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Download,
  Send,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type {
  PushSupportStatus,
  ReminderPreferences,
} from '../lib/pwaAndNotifications';
import { ModalDialog } from './ModalDialog';

interface AppAlertsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  isStandalone: boolean;
  canPromptInstall: boolean;
  isIos: boolean;
  pushSupportStatus: PushSupportStatus;
  notificationPermission: NotificationPermission | 'unsupported';
  reminderPrefs: ReminderPreferences;
  isBusy: boolean;
  feedbackMessage: string | null;
  feedbackTone: 'success' | 'warning' | null;
  onInstallClick: () => void;
  onEnableReminders: () => void;
  onDisableReminders: () => void;
  onSendTestNotification: () => void;
}

export function AppAlertsDialog({
  isOpen,
  onClose,
  isStandalone,
  canPromptInstall,
  isIos,
  pushSupportStatus,
  notificationPermission,
  reminderPrefs,
  isBusy,
  feedbackMessage,
  feedbackTone,
  onInstallClick,
  onEnableReminders,
  onDisableReminders,
  onSendTestNotification,
}: AppAlertsDialogProps) {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      subtitle="Pawnee City Hall Bulletin"
      title="Install App & Daily 9 AM Alerts"
    >
      <div className="space-y-5 text-sm text-[#1e1d1a]">
        {feedbackMessage && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
              feedbackTone === 'warning'
                ? 'border-[#991b1b]/35 bg-[#fee2e2] text-[#7f1d1d]'
                : 'border-[#166534]/35 bg-[#dcfce7] text-[#166534]'
            }`}
          >
            {feedbackMessage}
          </div>
        )}

        {/* Section 1: Installable PWA */}
        <section
          aria-labelledby="install-app-heading"
          className="rounded-lg border border-[#c8bfaa] bg-[#f6f2e8] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Smartphone
                className="mt-0.5 h-5 w-5 shrink-0 text-[#1f4a2c]"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="install-app-heading"
                  className="font-display text-base font-bold text-[#1f4a2c]"
                >
                  Install to Your Device
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5c584f]">
                  Launch <em>Guess or Knope</em> straight from your home
                  screen or dock like a native app, with instant loading and offline
                  access to opened binders.
                </p>
              </div>
            </div>

            {isStandalone && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#166534]/35 bg-[#dcfce7] px-2.5 py-1 text-[11px] font-bold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Installed</span>
              </span>
            )}
          </div>

          <div className="mt-3.5">
            {isStandalone ? (
              <p className="text-xs font-semibold text-[#166534]">
                Your Pawnee City Hall terminal is already installed on this device.
              </p>
            ) : canPromptInstall ? (
              <button
                type="button"
                onClick={onInstallClick}
                disabled={isBusy}
                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#1f4a2c] bg-[#1f4a2c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2b6139] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-4 w-4 text-[#f6d365]" aria-hidden="true" />
                <span>Install App</span>
              </button>
            ) : isIos ? (
              <div className="rounded-md border border-[#d6cebc] bg-[#fcfbf7] p-3 text-xs text-[#1e1d1a]">
                <p className="flex items-center gap-1.5 font-bold text-[#1f4a2c]">
                  <Share className="h-3.5 w-3.5 text-[#c88a18]" aria-hidden="true" />
                  <span>How to install on iPhone or iPad:</span>
                </p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[#5c584f]">
                  <li>
                    Tap the <strong>Share</strong> button in Safari&rsquo;s toolbar.
                  </li>
                  <li>
                    Select <strong>Add to Home Screen</strong>, then tap{' '}
                    <strong>Add</strong>.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="rounded-md border border-[#d6cebc] bg-[#fcfbf7] p-3 text-xs text-[#5c584f]">
                Use your browser&rsquo;s address bar install icon or menu (
                <strong>Install App</strong> / <strong>Add to Dock</strong> /{' '}
                <strong>Add to Home Screen</strong>) to install this game on your
                device.
              </div>
            )}
          </div>
        </section>

        {/* Section 2: ~9:00 AM Daily Binder Notification */}
        <section
          aria-labelledby="daily-reminder-heading"
          className="rounded-lg border border-[#c8bfaa] bg-[#f6f2e8] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {reminderPrefs.enabled ? (
                <BellRing
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#c88a18]"
                  aria-hidden="true"
                />
              ) : (
                <Bell
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#1f4a2c]"
                  aria-hidden="true"
                />
              )}
              <div>
                <h2
                  id="daily-reminder-heading"
                  className="font-display text-base font-bold text-[#1f4a2c]"
                >
                  Daily 9:00 AM Binder Notification
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5c584f]">
                  Get a reminder around <strong>9:00 AM</strong> ({reminderPrefs.timeZone}
                  ) letting you know the daily guess is available so you keep your
                  episode and character streaks alive.
                </p>
              </div>
            </div>

            {reminderPrefs.enabled && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#166534]/35 bg-[#dcfce7] px-2.5 py-1 text-[11px] font-bold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Active</span>
              </span>
            )}
          </div>

          <div className="mt-3.5 space-y-2.5">
            {pushSupportStatus === 'ios-install-required' ? (
              <p className="rounded-md border border-[#c88a18]/50 bg-[#f6d365]/35 p-3 text-xs font-medium text-[#4a3900]">
                On iPhone and iPad, install the app to your Home Screen first, then open
                it from your Home Screen to enable 9:00 AM notifications.
              </p>
            ) : pushSupportStatus === 'unsupported' ? (
              <p className="rounded-md border border-[#d6cebc] bg-[#fcfbf7] p-3 text-xs text-[#5c584f]">
                Notifications are not supported in this browser environment.
              </p>
            ) : notificationPermission === 'denied' ? (
              <p className="rounded-md border border-[#991b1b]/30 bg-[#fee2e2] p-3 text-xs text-[#7f1d1d]">
                Notifications are currently blocked in your browser site settings.
                Allow notifications for this site and try again.
              </p>
            ) : reminderPrefs.enabled ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  disabled={isBusy}
                  className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#1f4a2c]/30 bg-[#fcfbf7] px-3.5 py-2 text-xs font-bold text-[#1f4a2c] transition hover:border-[#1f4a2c] hover:bg-[#ebe3d0] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5 text-[#c88a18]" aria-hidden="true" />
                  <span>Send Test Notification</span>
                </button>

                <button
                  type="button"
                  onClick={onDisableReminders}
                  disabled={isBusy}
                  className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#991b1b]/35 bg-[#fee2e2] px-3.5 py-2 text-xs font-bold text-[#7f1d1d] transition hover:bg-[#fecaca] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Turn Off Reminders</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onEnableReminders}
                disabled={isBusy}
                className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#c88a18] bg-[#f6d365] px-4 py-2 text-xs font-extrabold text-[#1f4a2c] transition hover:bg-[#f9e08f] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <BellRing className="h-4 w-4 text-[#1f4a2c]" aria-hidden="true" />
                <span>Enable 9:00 AM Daily Reminder</span>
              </button>
            )}

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#5c584f]">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1f4a2c]"
                aria-hidden="true"
              />
              <span>
                Privacy: only your browser push endpoint and local timezone are stored to
                deliver the ~9:00 AM alert. No account or tracking, and turning off
                reminders deletes your subscription immediately.
              </span>
            </p>
          </div>
        </section>
      </div>
    </ModalDialog>
  );
}
