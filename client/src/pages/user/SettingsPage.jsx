import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/authApi';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/errorMessage';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { notify } = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    timezone: user?.timezone || 'UTC',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await authApi.updateProfile(profile);
      updateUser(updated);
      notify('Profile updated', 'success');
    } catch (err) {
      notify(getErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authApi.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      notify('Password changed and other sessions signed out', 'success');
    } catch (err) {
      notify(getErrorMessage(err, 'Failed to change password'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-400">Manage your profile, timezone, and security.</p>
      </div>

      <form
        onSubmit={handleProfileSave}
        className="space-y-4 rounded-xl border border-slate-800 bg-surface p-6"
      >
        <h2 className="text-base font-medium">Profile</h2>
        <Input
          label="Name"
          required
          value={profile.name}
          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
        />
        <Input label="Email" value={user?.email || ''} disabled className="opacity-60" />
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-300">Timezone</span>
          <select
            value={profile.timezone}
            onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
          >
            {!COMMON_TIMEZONES.includes(profile.timezone) && (
              <option value={profile.timezone}>{profile.timezone}</option>
            )}
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" loading={savingProfile}>
          Save profile
        </Button>
      </form>

      <form
        onSubmit={handlePasswordSave}
        className="space-y-4 rounded-xl border border-slate-800 bg-surface p-6"
      >
        <h2 className="text-base font-medium">Change Password</h2>
        <Input
          label="Current password"
          type="password"
          required
          value={passwords.currentPassword}
          onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
        />
        <Input
          label="New password"
          type="password"
          required
          placeholder="Min 8 chars, upper, lower & number"
          value={passwords.newPassword}
          onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
        />
        <Button type="submit" loading={savingPassword}>
          Update password
        </Button>
      </form>
    </div>
  );
}
