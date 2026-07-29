import { useState } from "react";
import { Lock, Unlock } from "lucide-react";
import { api } from "@/shared/ipc/client";
import { Button, Dialog, Input } from "@/shared/ui";
import { useUiStore } from "@/shared/stores/ui";
import { useEditorStore } from "@/shared/stores/editor";
import { useExplorerStore } from "@/shared/stores/explorer";

export function SecurityDialogs() {
  const protectId = useUiStore((s) => s.protectDialogDocId);
  const unlockId = useUiStore((s) => s.unlockDialogDocId);
  const close = useUiStore((s) => s.closeSecurityDialogs);
  const showToast = useUiStore((s) => s.showToast);
  const applyUnlocked = useEditorStore((s) => s.applyUnlocked);
  const refresh = useExplorerStore((s) => s.refresh);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onProtect() {
    if (!protectId) return;
    if (password.length < 6) {
      setError("Senha deve ter pelo menos 6 caracteres");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem");
      return;
    }
    try {
      await api.protectDocument(protectId, password);
      showToast("Documento protegido. Sem recuperação de senha no MVP.", "warning");
      await refresh();
      close();
      setPassword("");
      setConfirm("");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro");
    }
  }

  async function onUnlock() {
    if (!unlockId) return;
    try {
      const doc = await api.unlockDocument(unlockId, password);
      applyUnlocked(doc);
      close();
      setPassword("");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Senha inválida");
    }
  }

  return (
    <>
      <Dialog
        open={!!protectId}
        title="Proteger documento"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => void onProtect()}>
              Proteger
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-fg-secondary">
          O conteúdo será criptografado. Se perder a senha, o conteúdo ficará inacessível — não há
          recuperação no MVP.
        </p>
        <div className="flex flex-col gap-2">
          <Input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Confirmar senha"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
      </Dialog>

      <Dialog
        open={!!unlockId}
        title="Desbloquear documento"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => void onUnlock()}>
              Desbloquear
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <Input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void onUnlock();
            }}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
      </Dialog>
    </>
  );
}

export function UnlockPanel({ documentId, title }: { documentId: string; title: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const applyUnlocked = useEditorStore((s) => s.applyUnlocked);
  const openUnlock = useUiStore((s) => s.openUnlock);

  async function unlock() {
    try {
      const doc = await api.unlockDocument(documentId, password);
      applyUnlocked(doc);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Senha inválida");
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-editor px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Lock size={24} />
      </div>
      <div>
        <h2 className="text-lg font-semibold">{title || "Documento protegido"}</h2>
        <p className="mt-1 text-sm text-fg-secondary">Digite a senha para desbloquear</p>
      </div>
      <div className="w-full max-w-sm space-y-2">
        <Input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void unlock();
          }}
        />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button variant="primary" className="w-full" onClick={() => void unlock()}>
          <Unlock size={16} /> Desbloquear
        </Button>
        <button className="text-xs text-fg-muted hover:underline" onClick={() => openUnlock(documentId)}>
          Abrir diálogo
        </button>
      </div>
    </div>
  );
}
