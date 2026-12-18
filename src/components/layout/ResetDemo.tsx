import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { useToast } from "../../context/ToastContext";
import { Modal, Button } from "../ui";
import { cn } from "../../lib/utils";

export function ResetDemo({ className }: { className?: string }) {
  const { resetDemoData } = useStore();
  const { success } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("group inline-flex items-center gap-1.5 font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-px", className)}
      >
        <RotateCcw className="h-3 w-3 transition-transform duration-500 group-hover:-rotate-180" aria-hidden="true" />
        Reset demo data
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Reset the demo workspace?"
        description="This restores the original sample records and clears anything you have added in this browser."
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              Keep my changes
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                resetDemoData();
                setOpen(false);
                success("Demo data reset", "The original sample workspace has been restored.");
                navigate("/");
              }}
            >
              Reset demo data
            </Button>
          </div>
        }
      >
        <p className="text-[13px] leading-6 text-ink-muted">
          You will be signed out. Campaigns, contributions, pool entries, ad pools, organizer
          applications and notifications created during this session will be removed. This action
          cannot be undone.
        </p>
      </Modal>
    </>
  );
}
