import { useEffect, useState } from "react";
import { Button, Dialog, Input } from "@/shared/ui";
import { useUiStore } from "@/shared/stores/ui";

export function PromptDialog() {
  const prompt = useUiStore((s) => s.prompt);
  const closePrompt = useUiStore((s) => s.closePrompt);
  const [value, setValue] = useState("");

  useEffect(() => {
    if (prompt.open) {
      setValue(prompt.defaultValue);
    }
  }, [prompt.open, prompt.defaultValue]);

  function confirm() {
    const trimmed = value.trim();
    if (!trimmed) return;
    closePrompt(trimmed);
  }

  return (
    <Dialog
      open={prompt.open}
      title={prompt.title}
      onClose={() => closePrompt(null)}
      footer={
        <>
          <Button variant="ghost" onClick={() => closePrompt(null)}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={confirm} disabled={!value.trim()}>
            Confirmar
          </Button>
        </>
      }
    >
      <label className="mb-1.5 block text-xs font-medium text-fg-secondary">{prompt.label}</label>
      <Input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") confirm();
        }}
      />
    </Dialog>
  );
}
