import { toast } from "sonner";

type ActionHandler = () => void;

const handlers = new Map<string, ActionHandler>();

export function registerAction(id: string, handler: ActionHandler): () => void {
  handlers.set(id, handler);
  return () => {
    if (handlers.get(id) === handler) handlers.delete(id);
  };
}

export function runAction(id: string): boolean {
  const handler = handlers.get(id);
  if (!handler) {
    // Text tools are registered by the open editor, so none means there is no note to edit.
    if (id.startsWith("tools.")) toast.info("Open a note for editing first.");
    return false;
  }
  handler();
  return true;
}
