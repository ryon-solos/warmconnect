import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Megaphone, UserRound } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { AuthShell } from "../components/layout/AuthShell";
import { Button, Checkbox, DemoBadge, Input } from "../components/ui";
import { isEmail, roleHomePath } from "../lib/utils";

type AccountKind = "donor" | "advertiser";

function safeNext(next: string | null): string | null {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return null;
}

export function RegisterPage() {
  const { register, registerAdvertiser, currentUser } = useStore();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [kind, setKind] = useState<AccountKind>(
    searchParams.get("as") === "advertiser" ? "advertiser" : "donor",
  );
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) {
    return <Navigate to={next ?? roleHomePath(currentUser.role)} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name.";
    if (kind === "advertiser" && companyName.trim().length < 2) {
      nextErrors.companyName = "Enter your business or brand name.";
    }
    if (!isEmail(email)) nextErrors.email = "Enter a valid email address.";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    if (!terms) nextErrors.terms = "Please confirm you understand this is a demo workspace.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result =
      kind === "advertiser"
        ? await registerAdvertiser({ name, email, password, companyName, website })
        : await register({ name, email, password });
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      error("We couldn't create that account", result.error);
      return;
    }
    success(
      kind === "advertiser" ? "Advertiser account created" : "Account created",
      kind === "advertiser"
        ? "Your prepaid wallet starts at $0. Top it up to fund a sponsor pool."
        : "Welcome to your WarmConnect supporter workspace.",
    );
    navigate(next ?? roleHomePath(result.data.role), { replace: true });
  }

  const strength = password.length === 0 ? 0 : password.length >= 12 ? 3 : password.length >= 8 ? 2 : 1;

  return (
    <AuthShell>
      <div className="mb-5 flex items-center gap-2">
        <DemoBadge label="Demo registration" />
        <span className="text-[10.5px] text-ink-muted">Stored only in this browser.</span>
      </div>
      <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
        Create <span className="text-gradient-warm">an account.</span>
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-ink-muted">
        Supporter accounts track contributions and campaign volunteer applications. Advertiser
        accounts get a prepaid wallet and sponsor pool tools.
      </p>

      <div className="segmented mt-5 grid grid-cols-2 gap-1.5 p-1.5">
        {(
          [
            { value: "donor", label: "Supporter / donor", icon: UserRound, note: "Give to campaigns or the Direct Fund" },
            { value: "advertiser", label: "Advertiser", icon: Megaphone, note: "Prepay and sponsor qualified views" },
          ] as const
        ).map((option) => {
          const Icon = option.icon;
          const active = kind === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setKind(option.value);
                setErrors({});
              }}
              aria-pressed={active}
              className={`interactive-tile rounded-xl px-3 py-2.5 text-left text-[12px] font-semibold ${
                active
                  ? "bg-gradient-to-b from-white to-cream/70 text-pine-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_0_rgba(20,32,27,0.08),0_4px_10px_-4px_rgba(20,32,27,0.18)] ring-1 ring-ink/5"
                  : "text-ink-muted hover:bg-white/60 hover:text-ink"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Icon className={`h-3.5 w-3.5 transition-transform duration-300 ${active ? "scale-110 text-ember-600" : ""}`} aria-hidden="true" />
                {option.label}
              </span>
              <span className="mt-0.5 block text-[9.5px] font-normal leading-4 text-ink-muted">
                {option.note}
              </span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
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
        {kind === "advertiser" ? (
          <>
            <Input
              label="Business or brand name"
              required
              value={companyName}
              onChange={(event) => {
                setCompanyName(event.target.value);
                setErrors((current) => ({ ...current, companyName: "", form: "" }));
              }}
              error={errors.companyName}
              placeholder="e.g. Northline Coffee Roasters"
            />
            <Input
              label="Website"
              optional
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://example.com"
            />
            <p className="rounded-xl border border-sand bg-cream/60 px-3.5 py-2.5 text-[10.5px] leading-5 text-ink-muted">
              Advertisers pre-fund a wallet, create a pool against a campaign or the Direct Fund,
              and submit a creative for WarmConnect review. 97% of every qualified view goes to the
              recipient, 3% to the platform.
            </p>
          </>
        ) : null}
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
              className="absolute right-2 top-[32px] flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-ink-muted transition duration-200 hover:border-ink/10 hover:bg-white hover:text-pine-700 hover:shadow-paper active:scale-90"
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
                  className={`h-1 flex-1 rounded-full transition-all duration-500 ease-out ${strength >= level ? (strength === 3 ? "bg-gradient-to-r from-pine-400 to-pine-600 shadow-[0_0_8px_rgba(44,90,69,0.35)]" : "bg-gradient-to-r from-ember-300 to-ember-500") : "bg-sand"}`}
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
              I understand WarmConnect is a demonstration and no real payments, advertising or
              grants are processed. <span className="text-ember-500">*</span>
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
          {submitting
            ? "Creating account"
            : kind === "advertiser"
              ? "Create advertiser account"
              : "Create supporter account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[11px] text-ink-muted">
        Already have an account?{" "}
        <Link
          to={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-semibold text-pine-700 underline decoration-ember-300 underline-offset-2 transition hover:text-ember-700"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-center text-[10.5px] leading-5 text-ink-muted">
        Want to run campaigns?{" "}
        <Link to="/organizers/apply" className="font-semibold text-pine-700 hover:text-pine-600">
          Apply through the organizer portal
        </Link>
        .
      </p>
    </AuthShell>
  );
}
