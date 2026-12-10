import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { AuthShell } from "../components/layout/AuthShell";
import { Button, Checkbox, DemoBadge, Input } from "../components/ui";
import { isEmail } from "../lib/utils";

function safeNext(next: string | null): string | null {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return null;
}

export function RegisterPage() {
  const { register, currentUser, isOrganizer } = useStore();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) {
    return <Navigate to={next ?? (isOrganizer ? "/organizer" : "/dashboard")} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name.";
    if (!isEmail(email)) nextErrors.email = "Enter a valid email address.";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    if (!terms) nextErrors.terms = "Please confirm you understand this is a demo workspace.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await register({ name, email, password });
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      error("We couldn't create that account", result.error);
      return;
    }
    success("Account created", "Welcome to the WarmConnect demo community.");
    navigate(next ?? "/dashboard", { replace: true });
  }

  const strength = password.length === 0 ? 0 : password.length >= 12 ? 3 : password.length >= 8 ? 2 : 1;

  return (
    <AuthShell>
      <div className="mb-5 flex items-center gap-2">
        <DemoBadge label="Demo registration" />
        <span className="text-[10.5px] text-ink-muted">Stored only in this browser.</span>
      </div>
      <h1 className="font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
        Make an account — takes a minute.
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-ink-muted">
        Create a community account to keep track of requests, contributions and volunteering in one
        place. Organizer access is managed separately.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {errors.form ? (
          <div role="alert" className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]">
            {errors.form}
          </div>
        ) : null}
        <Input
          label="Full name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: "", form: "" }));
          }}
          error={errors.name}
          placeholder="e.g. Alex Rivera"
        />
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: "", form: "" }));
          }}
          error={errors.email}
          placeholder="you@example.com"
        />
        <div>
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({ ...current, password: "", form: "" }));
              }}
              error={errors.password}
              placeholder="At least 8 characters"
              hint="Use 8+ characters. This is a demo, so never reuse a real password."
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-[32px] flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition hover:bg-cream hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {password ? (
            <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((level) => (
                <span
                  key={level}
                  className={`h-1 flex-1 rounded-md ${strength >= level ? (strength === 3 ? "bg-pine-500" : "bg-ember-400") : "bg-sand"}`}
                />
              ))}
              <span className="ml-1 text-[9.5px] font-medium text-ink-muted">
                {strength === 3 ? "Strong" : strength === 2 ? "Good" : "Short"}
              </span>
            </div>
          ) : null}
        </div>
        <Input
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            setErrors((current) => ({ ...current, confirmPassword: "" }));
          }}
          error={errors.confirmPassword}
          placeholder="Repeat your password"
        />
        <Checkbox
          label={
            <>
              I understand WarmConnect is a demonstration and no real assistance or payments are
              processed. <span className="text-ember-500">*</span>
            </>
          }
          checked={terms}
          onChange={(event) => {
            setTerms(event.target.checked);
            setErrors((current) => ({ ...current, terms: "" }));
          }}
          error={errors.terms}
        />
        <Button
          type="submit"
          variant="accent"
          size="lg"
          fullWidth
          loading={submitting}
          trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        >
          {submitting ? "Creating account" : "Create community account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[11px] text-ink-muted">
        Already have an account?{" "}
        <Link to={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-ember-600 hover:text-ember-700">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
