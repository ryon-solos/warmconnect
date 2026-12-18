import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { useToast } from "../context/ToastContext";
import { AuthShell } from "../components/layout/AuthShell";
import { Button, DemoBadge, Input } from "../components/ui";
import { roleHomePath } from "../lib/utils";

const demoAccounts = [
  {
    role: "Donor",
    name: "Maya Thompson",
    email: "donor@warmconnect.demo",
    description: "Contribution history, supported campaigns and volunteer applications.",
  },
  {
    role: "Organizer",
    name: "Nadia Osei",
    email: "organizer@warmconnect.demo",
    description: "Campaigns, private pool expenses, contributions and volunteer approvals.",
  },
  {
    role: "Advertiser",
    name: "Daniel Reyes",
    email: "advertiser@warmconnect.demo",
    description: "Prepaid wallet, ad pools with pacing, creatives and daily statements.",
  },
  {
    role: "WarmConnect team",
    name: "Priya Shah",
    email: "admin@warmconnect.demo",
    description: "Organizer applications, ad review and Direct Fund grants.",
  },
];

function safeNext(next: string | null): string | null {
  if (!next) return null;
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return null;
}

export function LoginPage() {
  const { login, currentUser } = useStore();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [quickFilled, setQuickFilled] = useState<string | null>(null);

  if (currentUser) {
    return <Navigate to={next ?? roleHomePath(currentUser.role)} replace />;
  }

  function fillDemo(accountEmail: string) {
    setEmail(accountEmail);
    setPassword("demo1234");
    setErrors({});
    setQuickFilled(accountEmail);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    if (!password) nextErrors.password = "Enter your password.";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    setErrors({});
    const result = await login(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      error("Sign-in failed", result.error);
      return;
    }
    success("Welcome back", `Signed in as ${result.data.name} (${result.data.role}).`);
    navigate(next ?? roleHomePath(result.data.role), { replace: true });
  }

  return (
    <AuthShell>
      <div className="mb-6 flex items-center gap-2">
        <DemoBadge label="Demo sign-in" />
        <span className="text-[10.5px] text-ink-muted">Pick a sample role below or type credentials.</span>
      </div>
      <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
        Welcome <span className="text-gradient-warm">back.</span>
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-ink-muted">
        Each demo account opens a different workspace: donor dashboard, organizer workspace,
        advertiser portal or the WarmConnect team admin.
      </p>
      <p className="mt-2 text-[11px] leading-5 text-ink-muted">
        Organizer in the field?{" "}
        <Link to="/companion" className="font-semibold text-pine-700 hover:text-pine-600 hover:underline">
          Open the field companion
        </Link>{" "}
        for alerts and application approvals.
      </p>

      {next ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-ice-200 bg-ice-50/70 px-3 py-2.5 text-[11px] leading-5 text-ink-600">
          <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice-600" aria-hidden="true" />
          Sign in to continue to <span className="font-semibold">{next}</span>.
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {errors.form ? (
          <div role="alert" className="rounded-xl border border-[#F2CFC9] bg-[#FDF5F3] px-3.5 py-2.5 text-[12px] font-medium text-[#8C231A]">
            {errors.form}
          </div>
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
        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((current) => ({ ...current, password: "", form: "" }));
            }}
            error={errors.password}
            placeholder="Your password"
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
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-ink-muted">All demo accounts use password demo1234.</span>
          <Link to="/register" className="text-[11.5px] font-semibold text-pine-700 underline decoration-ember-300 underline-offset-2 transition hover:text-ember-700 hover:decoration-ember-500">
            Need an account?
          </Link>
        </div>
        <Button
          type="submit"
          variant="accent"
          size="lg"
          fullWidth
          loading={submitting}
          trailingIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        >
          {submitting ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <div className="mt-7">
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-sand" aria-hidden="true" />
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">Demo accounts</span>
          <span className="h-px flex-1 bg-sand" aria-hidden="true" />
        </div>
        <div className="stagger-in mt-3 space-y-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account.email)}
              className={`interactive-tile group w-full rounded-xl border p-3 text-left shadow-paper ${
                quickFilled === account.email
                  ? "border-pine-600 bg-gradient-to-br from-pine-50 to-white ring-2 ring-pine-600/20 shadow-soft"
                  : "border-ink/12 bg-gradient-to-b from-white to-cream/40 hover:border-pine-300 hover:shadow-soft"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] font-semibold text-ink">
                    {account.role} · {account.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-ink-muted">{account.email}</p>
                  <p className="mt-1 text-[10px] leading-4 text-ink-muted/80">{account.description}</p>
                </div>
                <span
                  className={`mt-0.5 shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wide shadow-sm transition-all duration-200 ${
                    quickFilled === account.email
                      ? "animate-pop bg-gradient-to-b from-pine-600 to-pine-800 text-white shadow-button"
                      : "bg-gradient-to-b from-white to-cream text-ink-600 ring-1 ring-sand group-hover:text-pine-700 group-hover:ring-pine-200"
                  }`}
                >
                  {quickFilled === account.email ? "Filled" : "Use"}
                </span>
              </div>
            </button>
          ))}
        </div>
        {quickFilled ? (
          <p className="mt-2 flex animate-fade-in items-center gap-1.5 text-[10.5px] font-medium text-pine-700">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Credentials filled. Press “Sign in” to continue. Password: demo1234
          </p>
        ) : (
          <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-ink-muted">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            All four demo accounts use the password <span className="font-mono font-semibold">demo1234</span>.
          </p>
        )}
      </div>

      <p className="mt-6 text-center text-[11px] text-ink-muted">
        New here?{" "}
        <Link to="/register" className="font-semibold text-pine-700 hover:text-pine-600">
          Create a supporter account
        </Link>{" "}
        or{" "}
        <Link to="/organizers/apply" className="font-semibold text-pine-700 hover:text-pine-600">
          apply as an organizer
        </Link>
        .
      </p>
    </AuthShell>
  );
}
