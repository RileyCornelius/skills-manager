import { useMemo, useState } from "react";
import { FilePlus2, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getErrorMessage } from "../lib/error";
import { cn } from "../utils";

interface Props {
  existingNames?: string[];
  onCreate: (name: string, description?: string) => Promise<void>;
}

function validateSkillName(
  raw: string,
  existingLower: Set<string>
): "leadingDot" | "separator" | "duplicate" | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(".")) return "leadingDot";
  if (trimmed.includes("/") || trimmed.includes("\\")) return "separator";
  if (existingLower.has(trimmed.toLowerCase())) return "duplicate";
  return null;
}

export function CreateSkillForm({ existingNames = [], onCreate }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const existingLower = useMemo(
    () => new Set(existingNames.map((item) => item.trim().toLowerCase()).filter(Boolean)),
    [existingNames]
  );

  const trimmedName = name.trim();
  const validationError = validateSkillName(name, existingLower);
  const validationMessage = validationError
    ? t(`install.create.errors.${validationError}`)
    : null;
  const errorMessage = validationMessage ?? submitError;
  const canSubmit = trimmedName.length > 0 && validationError === null && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setSubmitError(null);
    try {
      await onCreate(trimmedName, description.trim() || undefined);
      setName("");
      setDescription("");
    } catch (error: unknown) {
      setSubmitError(getErrorMessage(error, t("common.error")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-panel max-w-lg p-5">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface-hover">
        <FilePlus2 className="h-5 w-5 text-tertiary" />
      </div>
      <h2 className="mb-1 text-[14px] font-medium text-primary">
        {t("install.create.title")}
      </h2>
      <p className="mb-4 text-[13px] text-muted">
        {t("install.create.description")}
      </p>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="create-skill-name"
            className="mb-1 block text-[13px] font-medium text-tertiary"
          >
            {t("install.create.nameLabel")}
          </label>
          <input
            id="create-skill-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (submitError) setSubmitError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={t("install.create.namePlaceholder")}
            disabled={loading}
            className={cn(
              "app-input w-full bg-background",
              errorMessage && "border-danger hover:border-danger focus:border-danger"
            )}
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {errorMessage && (
            <p role="alert" className="mt-1 text-[12px] text-danger">
              {errorMessage}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="create-skill-description"
            className="mb-1 block text-[13px] font-medium text-tertiary"
          >
            {t("install.create.descriptionLabel")}
          </label>
          <textarea
            id="create-skill-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={t("install.create.descriptionPlaceholder")}
            disabled={loading}
            className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-[13px] leading-5 text-primary outline-none transition-[border-color,box-shadow] placeholder:text-faint hover:border-border-strong focus:border-accent"
          />
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => { void handleSubmit(); }}
            disabled={!canSubmit}
            className="app-button-primary flex w-full"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FilePlus2 className="h-3.5 w-3.5" />
            )}
            {loading ? t("common.loading") : t("install.create.submit")}
          </button>
        </div>
      </div>
    </div>
  );
}
