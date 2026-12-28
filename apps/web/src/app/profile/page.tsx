'use client';

import { useEffect, useState } from 'react';
import { DAY_LABELS } from '@ptb/shared';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface MeResponse {
  user: {
    fullName: string;
    phone?: string | null;
    avatarUrl?: string | null;
    city?: string | null;
    district?: string | null;
    role: string;
    studentProfile?: {
      university?: string | null;
      major?: string | null;
      skills: string[];
      cvUrl?: string | null;
      bio?: string | null;
      availabilities: Array<{ dayOfWeek: number; startTime: string; endTime: string }>;
    } | null;
    employerProfile?: {
      companyName?: string | null;
      industry?: string | null;
      description?: string | null;
      verified: boolean;
    } | null;
  };
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Hồ Chí Minh');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [bio, setBio] = useState('');
  const [availDays, setAvailDays] = useState<number[]>([2, 4, 6]);
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      apiFetch<MeResponse>('/auth/me').then((d) => {
        const u = d.user;
        setFullName(u.fullName);
        setPhone(u.phone ?? '');
        setAvatarUrl(u.avatarUrl ?? '');
        setCity(u.city ?? 'Hồ Chí Minh');
        if (u.studentProfile) {
          setUniversity(u.studentProfile.university ?? '');
          setMajor(u.studentProfile.major ?? '');
          setSkillsText(u.studentProfile.skills.join(', '));
          setCvUrl(u.studentProfile.cvUrl ?? '');
          setBio(u.studentProfile.bio ?? '');
          if (u.studentProfile.availabilities.length > 0) {
            setAvailDays(u.studentProfile.availabilities.map((a) => a.dayOfWeek));
          }
        }
        if (u.employerProfile) {
          setCompanyName(u.employerProfile.companyName ?? '');
          setIndustry(u.employerProfile.industry ?? '');
        }
      });
    }
  }, [authLoading, user]);

  const toggleDay = (d: number) => {
    setAvailDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      await apiFetch('/users/avatar', {
        method: 'POST',
        body: JSON.stringify({ url: dataUrl }),
      });
      setAvatarUrl(dataUrl);
      setSavedMsg('Đã cập nhật ảnh đại diện!');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await apiFetch('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          phone: phone || undefined,
          city: city || undefined,
          ...(user?.role === 'student'
            ? {
                studentProfile: {
                  university: university || undefined,
                  major: major || undefined,
                  skills: skillsText
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  bio: bio || undefined,
                  availabilities: availDays.map((dayOfWeek) => ({
                    dayOfWeek,
                    startTime: '18:00',
                    endTime: '22:00',
                  })),
                },
              }
            : {}),
          ...(user?.role === 'employer'
            ? {
                employerProfile: {
                  companyName: companyName || undefined,
                  industry: industry || undefined,
                },
              }
            : {}),
        }),
      });
      if (user?.role === 'student' && cvUrl.trim()) {
        await apiFetch('/users/cv', {
          method: 'POST',
          body: JSON.stringify({ url: cvUrl.trim() }),
        });
      }
      setSavedMsg('Đã cập nhật hồ sơ thành công!');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return <main className="mx-auto max-w-2xl px-4 py-10">Đang tải...</main>;
  if (!user) return <main className="mx-auto max-w-2xl px-4 py-10">Vui lòng đăng nhập.</main>;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Hồ sơ cá nhân</h1>

        {savedMsg && (
          <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{savedMsg}</div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <img
              src={avatarUrl || '/logo.png'}
              alt="Avatar"
              className="h-14 w-14 rounded-full object-cover ring-2 ring-white"
            />
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700">
                Ảnh đại diện (PNG/JPG)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFile}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Họ và tên</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Số điện thoại</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Thành phố</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {user.role === 'student' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Trường đại học</label>
                  <input
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Chuyên ngành</label>
                  <input
                    type="text"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Kỹ năng (phân cách bằng dấu phẩy)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Ngày rảnh (18:00 - 22:00)
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                    const active = availDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDay(d)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {DAY_LABELS[d]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Link CV (Google Drive / PDF URL)
                </label>
                <input
                  type="url"
                  value={cvUrl}
                  onChange={(e) => setCvUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Giới thiệu</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
            </>
          )}

          {user.role === 'employer' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Tên cửa hàng / Công ty</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Lĩnh vực</label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </button>
        </form>
      </div>
    </main>
  );
}
