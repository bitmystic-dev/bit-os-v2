import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  updateDisplayName,
  updateEmailAddress,
  updatePasswordWith,
  deleteAccount,
  signOut,
} from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/account")({
  component: AccountPage,
});

type Msg = { kind: "ok" | "err"; text: string } | null;

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bitos-window">
      <div className="bitos-titlebar"><span>{title}</span></div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}

function Field({
  label, type = "text", value, onChange, placeholder, autoComplete,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider opacity-70 mb-1">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full bg-input border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring font-mono"
      />
    </label>
  );
}

function Status({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p className={`font-mono text-xs ${msg.kind === "ok" ? "text-primary" : "text-destructive"}`}>
      {msg.kind === "ok" ? "» " : "! "}{msg.text}
    </p>
  );
}

function AccountPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Display name
  const [name, setName] = useState(user?.displayName ?? "");
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState<Msg>(null);

  // Email
  const [email, setEmail] = useState(user?.email ?? "");
  const [emailPwd, setEmailPwd] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<Msg>(null);

  // Password
  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [newPwd2, setNewPwd2] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<Msg>(null);

  // Delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [delPwd, setDelPwd] = useState("");
  const [delConfirm, setDelConfirm] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delMsg, setDelMsg] = useState<Msg>(null);

  if (!user) return null;

  async function saveName() {
    setNameBusy(true); setNameMsg(null);
    try {
      await updateDisplayName(name);
      setNameMsg({ kind: "ok", text: "Display name updated" });
    } catch (e: any) {
      setNameMsg({ kind: "err", text: e?.message ?? "Failed" });
    } finally { setNameBusy(false); }
  }

  async function saveEmail() {
    setEmailBusy(true); setEmailMsg(null);
    try {
      await updateEmailAddress(email, emailPwd);
      setEmailMsg({ kind: "ok", text: "Email updated. You may need to sign in again." });
      setEmailPwd("");
    } catch (e: any) {
      setEmailMsg({ kind: "err", text: e?.message ?? "Failed" });
    } finally { setEmailBusy(false); }
  }

  async function savePwd() {
    setPwdMsg(null);
    if (newPwd !== newPwd2) { setPwdMsg({ kind: "err", text: "New passwords do not match" }); return; }
    setPwdBusy(true);
    try {
      await updatePasswordWith(curPwd, newPwd);
      setPwdMsg({ kind: "ok", text: "Password updated — signing out for safety." });
      setCurPwd(""); setNewPwd(""); setNewPwd2("");
      setTimeout(async () => {
        await signOut();
        navigate({ to: "/login" });
      }, 900);
    } catch (e: any) {
      setPwdMsg({ kind: "err", text: e?.message ?? "Failed" });
    } finally { setPwdBusy(false); }
  }

  async function confirmDelete() {
    setDelMsg(null);
    if (delConfirm.trim() !== "DELETE") {
      setDelMsg({ kind: "err", text: 'Type DELETE to confirm' }); return;
    }
    setDelBusy(true);
    try {
      await deleteAccount(delPwd);
      navigate({ to: "/login" });
    } catch (e: any) {
      setDelMsg({ kind: "err", text: e?.message ?? "Failed" });
      setDelBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl w-full space-y-4">
      <header className="px-1">
        <h1 className="font-display text-2xl">account.cfg</h1>
        <p className="text-xs opacity-70 font-mono">manage credentials &amp; identity</p>
      </header>

      <Panel title="identity">
        <Field label="Display name" value={name} onChange={setName} placeholder="operator" />
        <div className="flex items-center gap-3">
          <button className="bitos-btn" disabled={nameBusy || name.trim() === user.displayName} onClick={saveName}>
            {nameBusy ? "saving…" : "save name"}
          </button>
          <Status msg={nameMsg} />
        </div>
      </Panel>

      <Panel title="email">
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field label="Current password" type="password" value={emailPwd} onChange={setEmailPwd} autoComplete="current-password" />
        <div className="flex items-center gap-3">
          <button
            className="bitos-btn"
            disabled={emailBusy || !emailPwd || email.trim().toLowerCase() === user.email.toLowerCase()}
            onClick={saveEmail}
          >
            {emailBusy ? "updating…" : "update email"}
          </button>
          <Status msg={emailMsg} />
        </div>
      </Panel>

      <Panel title="password">
        <Field label="Current password" type="password" value={curPwd} onChange={setCurPwd} autoComplete="current-password" />
        <Field label="New password" type="password" value={newPwd} onChange={setNewPwd} autoComplete="new-password" />
        <Field label="Confirm new password" type="password" value={newPwd2} onChange={setNewPwd2} autoComplete="new-password" />
        <div className="flex items-center gap-3">
          <button
            className="bitos-btn"
            disabled={pwdBusy || !curPwd || newPwd.length < 6 || !newPwd2}
            onClick={savePwd}
          >
            {pwdBusy ? "updating…" : "change password"}
          </button>
          <Status msg={pwdMsg} />
        </div>
      </Panel>

      <Panel title="danger.zone">
        <p className="text-xs opacity-80 font-mono">
          Permanently delete your account and all data. This action cannot be undone.
        </p>
        {!confirmOpen ? (
          <button
            className="bitos-btn !text-destructive !border-destructive"
            onClick={() => setConfirmOpen(true)}
          >
            delete account
          </button>
        ) : (
          <div className="space-y-3 border border-destructive/50 rounded-md p-3">
            <Field label="Current password" type="password" value={delPwd} onChange={setDelPwd} autoComplete="current-password" />
            <Field label='Type DELETE to confirm' value={delConfirm} onChange={setDelConfirm} placeholder="DELETE" />
            <div className="flex items-center gap-2 flex-wrap">
              <button
                className="bitos-btn !text-destructive !border-destructive"
                disabled={delBusy || !delPwd || delConfirm.trim() !== "DELETE"}
                onClick={confirmDelete}
              >
                {delBusy ? "deleting…" : "permanently delete"}
              </button>
              <button className="bitos-btn" disabled={delBusy} onClick={() => { setConfirmOpen(false); setDelMsg(null); setDelPwd(""); setDelConfirm(""); }}>
                cancel
              </button>
              <Status msg={delMsg} />
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
