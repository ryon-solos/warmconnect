import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { ASSISTANCE_CATEGORIES, REQUEST_STATUS_META } from "../lib/constants";
import { formatDate } from "../lib/utils";
import {
  Badge,
  Button,
  ButtonLink,
  DemoBadge,
  Input,
} from "../components/ui";
import { RequestProgress, RequestTimeline } from "../components/domain/RequestTimeline";
import { RequestStatusBadge, UrgencyBadge } from "../components/domain/StatusBadges";

export function TrackRequestPage() {
  const { db, currentUser } = useStore();
  const { requestId } = useParams();
  const navigate = useNavigate();
  const [value, setValue] = useState(requestId ?? "");
  const [lookupId, setLookupId] = useState(requestId ? requestId.trim().toUpperCase() : "");
  const [errorMessage, setErrorMessage] = useState("");
  const [notFound, setNotFound] = useState(false);

  const request = lookupId
    ? db.requests.find((item) => item.id.toUpperCase() === lookupId.toUpperCase())
    : undefined;

  const isOwner =
    Boolean(request && currentUser) &&
    (request?.userId === currentUser?.id ||
      request?.email.toLowerCase() === currentUser?.email.toLowerCase());

  useEffect(() => {
    if (requestId) {
      setValue(requestId);
      setLookupId(requestId.trim().toUpperCase());
      setNotFound(false);
      setErrorMessage("");
    }
  }, [requestId]);

  useEffect(() => {
    if (lookupId && !request) setNotFound(true);
    else setNotFound(false);
  }, [lookupId, request]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = value.trim().toUpperCase();
    if (!/^WC-[A-Z0-9]{6}$/.test(cleaned)) {
      setErrorMessage("Request IDs look like WC-4K7P2M. Check the confirmation you received.");
      setNotFound(false);
      return;
    }
    setErrorMessage("");
    setLookupId(cleaned);
    navigate(`/track/${cleaned}`, { replace: false });
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="eyebrow">Track your request</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-[44px]">
            Know exactly where things stand.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[14px] leading-7 text-ink-muted">
            Enter the request ID from your confirmation. Public tracking intentionally hides your
            contact details and personal situation.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mx-auto mt-8 max-w-xl rounded-3xl border border-sand bg-white p-4 shadow-soft sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Request ID"
                value={value}
                onChange={(event) => {
                  setValue(event.target.value.toUpperCase());
                  setErrorMessage("");
                }}
                error={errorMessage}
                placeholder="WC-4K7P2M"
                className="font-mono uppercase tracking-wider"
                autoComplete="off"
                maxLength={9}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="sm:mb-0.5"
              leadingIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            >
              Track
            </Button>
          </div>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-ink-muted">
            <LockKeyhole className="h-3 w-3" aria-hidden="true" />
            Status only — never your contact details.
            <span className="text-ink-muted/60">Try a demo ID:</span>
            <button
              type="button"
              className="font-mono font-semibold text-ember-600 underline decoration-ember-200 underline-offset-2 hover:decoration-ember-500"
              onClick={() => {
                setValue("WC-4K7P2M");
                setLookupId("WC-4K7P2M");
                setErrorMessage("");
                navigate("/track/WC-4K7P2M");
              }}
            >
              WC-4K7P2M
            </button>
          </p>
        </form>

        {notFound && lookupId ? (
          <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-[#F2CFC9] bg-[#FDF7F5] p-6 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FBE9E7] text-[#B42318]">
              <TriangleAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 text-[16px] font-semibold text-ink">We couldn't find that request</h2>
            <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-6 text-ink-muted">
              Request IDs are case-insensitive but must match exactly. If your request was submitted
              in a different browser, this local demo workspace won't contain it.
            </p>
            <ButtonLink to="/request-help" variant="outline" size="sm" className="mt-4">
              Submit a new request
            </ButtonLink>
          </div>
        ) : null}

        {request ? (
          <div className="mt-8 overflow-hidden rounded-[28px] border border-sand bg-white shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand px-5 py-5 sm:px-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12px] font-semibold tracking-wider text-ink-muted">
                    {request.id}
                  </span>
                  <RequestStatusBadge status={request.status} />
                  <UrgencyBadge urgency={request.urgency} />
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.01em] text-ink">
                  Assistance request for {request.fullName.split(" ")[0]}
                </h2>
                <p className="mt-1 text-[11.5px] text-ink-muted">
                  Submitted {formatDate(request.createdAt)} · Last updated {formatDate(request.updatedAt)}
                </p>
              </div>
              <DemoBadge label="Private tracker · demo" />
            </div>

            <div className="px-5 py-5 sm:px-7 sm:py-6">
              <div className="rounded-2xl bg-cream/60 p-4 sm:p-5">
                <RequestProgress request={request} />
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-[1.1fr_0.9fr]">
                <div>
                  <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-muted">Request details</h3>
                  <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Location</dt>
                      <dd className="mt-0.5 flex items-start gap-1.5 text-[12.5px] font-medium text-ink">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember-500" aria-hidden="true" />
                        {request.location}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">People supported</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                        <Users className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        {request.peopleCount} {request.peopleCount === 1 ? "person" : "people"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Assistance categories</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {request.categories.map((category) => (
                          <Badge key={category}>
                            {ASSISTANCE_CATEGORIES.find((item) => item.value === category)?.short}
                          </Badge>
                        ))}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex items-start gap-2 rounded-2xl border border-ice-200 bg-ice-50/60 p-3.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ice-600" aria-hidden="true" />
                    <p className="text-[11px] leading-5 text-ink-600">
                      For your privacy this public tracker never shows your email, phone, address,
                      situation description or internal organizer notes.
                    </p>
                  </div>

                  {isOwner ? (
                    <div className="mt-4 rounded-2xl bg-ink p-4 text-cream">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ember-300">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Signed in as the requester
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-white/60">
                        Your private timeline is available in your dashboard.
                      </p>
                      <ButtonLink to="/dashboard/requests" variant="accent" size="sm" className="mt-3">
                        Open my requests
                      </ButtonLink>
                    </div>
                  ) : null}
                </div>

                <div>
                  <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-muted">Status history</h3>
                  <div className="mt-3">
                    <RequestTimeline request={request} publicView />
                  </div>
                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-cream/70 p-3 text-[10.5px] leading-5 text-ink-muted">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {REQUEST_STATUS_META[request.status].description}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-sand pt-5">
                <ButtonLink to="/request-help" variant="outline" size="sm">
                  Need something else?
                </ButtonLink>
                <ButtonLink
                  to="/campaigns"
                  variant="ghost"
                  size="sm"
                  trailingIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Explore campaigns
                </ButtonLink>
                <Link to="/transparency" className="ml-auto text-[11px] font-semibold text-ink-muted hover:text-ink">
                  How we protect private data
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        {!lookupId ? (
          <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { title: "Keep your ID", body: "It's shown after submission and in your dashboard.", icon: Sparkles },
              { title: "Status only", body: "Public tracking never exposes personal data.", icon: ShieldCheck },
              { title: "Stay in touch", body: "A coordinator updates the request as it progresses.", icon: Clock },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-sand/80 bg-white/60 p-4">
                  <Icon className="h-4 w-4 text-ember-500" aria-hidden="true" />
                  <p className="mt-2 text-[12px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-ink-muted">{item.body}</p>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
