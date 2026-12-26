import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { IpucLogo } from "@/components/brand/logos";
import { Instagram } from "@/components/brand/social-icons";
import { Coin, StaminaLogo } from "@/components/stamina/brand";
import { archivo } from "@/components/stamina/font";
import { Container } from "@/components/ui/section";
import { MANUAL_BONUS } from "@/config/stamina";
import { directiva, type Leader } from "@/config/youth";
import { cn } from "@/lib/cn";
import { EARLY_BEFORE_MIN, STREAK_LENGTH, STREAK_STAMS } from "@/lib/stamina/rules";
import { Countdown } from "./countdown";
import { RegistrationWizard } from "./registration-wizard";

export const metadata: Metadata = {
  title: "Jóvenes · STAMINA 2027",
  description:
    "Ministerio de Jóvenes IPUC Ferrería Bariloche. Inscríbete, crea tu cuenta STAMINA y desbloquea cada evento de 2027. Viernes 7:00 p. m.",
  alternates: { canonical: "/jovenes" },
  openGraph: { url: "/jovenes", title: "STAMINA 2027 · Jóvenes IPUCFB" },
};

const STEPS = [
  { title: "Llega", text: "Busca la pantalla con el QR en la entrada. Se enciende una hora antes de empezar." },
  { title: "Escanéalo", text: "Con la cámara de tu celular. El QR sabe qué evento es y a qué hora llegaste." },
  { title: "Recarga", text: "Tu cuenta recibe los STAMS y el evento queda desbloqueado en tu mapa del año." },
];

const EARN = [
  { what: "Venir a un culto", stams: 10 },
  { what: `Llegar a orar ${EARLY_BEFORE_MIN} minutos antes`, stams: 15 },
  { what: "Servir en un culto", stams: MANUAL_BONUS.SERVE },
  { what: "Traer a un amigo nuevo", stams: MANUAL_BONUS.FRIEND },
  { what: `Venir a ${STREAK_LENGTH} cultos seguidos`, stams: STREAK_STAMS },
];

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const button =
  "st-title st-pixel inline-flex min-h-14 items-center justify-center px-7 py-3 text-center text-xl transition-colors";
const heading = "st-title text-[clamp(2.4rem,7vw,4.5rem)] text-balance";

function LeaderCard({ leader }: { leader: Leader }) {
  return (
    <li className="border-t-4 border-coal pt-5">
      <div className="flex items-center gap-4">
        {leader.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={leader.photo} alt="" width={96} height={96} loading="lazy" className="st-pixel size-24 shrink-0 bg-bone-deep object-cover" />
        ) : (
          <span aria-hidden className="st-title st-pixel grid size-24 shrink-0 place-items-center bg-blaze text-4xl">
            {leader.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="st-title text-2xl">{leader.name}</h3>
          <p className="font-semibold text-rust">{leader.role}</p>
          {leader.instagram && (
            <a
              href={`https://www.instagram.com/${leader.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 py-1.5 text-sm font-semibold underline-offset-4 hover:underline"
            >
              <Instagram className="size-4 shrink-0" /> <span className="truncate">@{leader.instagram}</span>
            </a>
          )}
        </div>
      </div>
      <p className="mt-4 leading-relaxed text-ash">{leader.bio}</p>
    </li>
  );
}

function LockedChip({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-3 bg-coal/85 px-4 py-3">
      <Lock className="size-5 shrink-0 text-coin" aria-hidden />
      <span>
        <b className="block">{label}</b>
        <span className="text-sm text-smoke">Muy pronto</span>
      </span>
    </li>
  );
}

export default function JovenesPage() {
  return (
    <div className={`${archivo.variable} min-h-svh overflow-x-clip bg-coal text-bone`}>
      <header>
        <Container className="flex h-20 items-center justify-between gap-4">
          <Link href="/" aria-label="Volver a ipucfb.com" className="flex min-h-11 items-center gap-3 text-smoke transition-colors hover:text-bone">
            <ArrowLeft className="size-5" aria-hidden />
            <IpucLogo tone="white" className="h-10 w-auto" />
          </Link>
          <nav className="flex items-center gap-5 font-semibold">
            <a href="#directiva" className="hidden py-2.5 hover:text-coin sm:block">
              Directiva
            </a>
            <a href="#inscripcion" className="hidden py-2.5 hover:text-coin sm:block">
              Inscripción
            </a>
            <Link href="/jovenes/entrar" className="border-2 border-bone px-4 py-2 transition-colors hover:bg-bone hover:text-coal">
              Mi cuenta
            </Link>
          </nav>
        </Container>
      </header>

      <main>
        {/* ── Portada: la batería se carga al entrar ── */}
        <section className="pb-16 pt-8 sm:pb-24 sm:pt-14">
          <Container>
            <h1>
              <StaminaLogo className="st-charge w-full" />
              <span className="st-title mt-6 block text-[clamp(1.5rem,4.2vw,3rem)]">Jóvenes IPUC Ferrería Bariloche</span>
            </h1>
            <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-end">
              <div>
                <p className="max-w-lg text-xl leading-relaxed text-smoke">
                  Un año para encender el fuego y no dejarlo apagar. Nos vemos los viernes a las 7:00 p. m.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#inscripcion" className={cn(button, "bg-blaze text-coal hover:bg-coin")}>
                    Inscríbete
                  </a>
                  <Link href="/jovenes/entrar" className={cn(button, "bg-bone text-coal hover:bg-coin")}>
                    Crea tu cuenta
                  </Link>
                </div>
              </div>
              <Countdown />
            </div>
          </Container>
        </section>

        {/* ── Cómo funciona ── */}
        <section id="stams" className="bg-bone py-20 text-coal sm:py-28">
          <Container>
            <h2 className={cn(heading, "max-w-3xl")}>Llega, escanea y recarga</h2>
            <p className="mt-4 max-w-2xl text-lg text-ash">
              Un solo QR para todo el año y una cuenta que es tuya. Cada vez que vienes ganas STAMS, la moneda de los jóvenes, y los
              cambias por premios.
            </p>
            <div className="mt-12 grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
              <ol className="space-y-8">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="grid grid-cols-[3.5rem_1fr] gap-4">
                    <span aria-hidden className="st-title st-pixel grid size-14 place-items-center bg-blaze text-2xl">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="st-title text-2xl">{s.title}</h3>
                      <p className="mt-1 text-lg text-ash">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="st-pixel self-start bg-coal p-6 text-bone sm:p-8">
                <h3 className="st-title flex items-center gap-3 text-3xl">
                  <Coin className="size-10" /> Así ganas STAMS
                </h3>
                <ul className="mt-4 divide-y divide-coal-line">
                  {EARN.map((e) => (
                    <li key={e.what} className="flex items-baseline justify-between gap-4 py-3">
                      <span>{e.what}</span>
                      <span className="st-title shrink-0 text-2xl text-coin">+{e.stams}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/jovenes/entrar" className={cn(button, "mt-5 w-full bg-blaze text-coal hover:bg-coin")}>
                  Crea tu cuenta
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* ── Versículo ── */}
        <section aria-label="Joel 2:28" className="bg-blaze py-16 text-coal sm:py-20">
          <Container>
            <blockquote className="max-w-4xl">
              <p className="text-xl font-semibold">«Y después de esto derramaré mi Espíritu sobre toda carne… vuestros ancianos soñarán sueños,</p>
              <p className={cn(heading, "mt-2")}>y vuestros jóvenes verán visiones.»</p>
              <footer className="mt-4 text-lg font-bold">Joel 2:28</footer>
            </blockquote>
          </Container>
        </section>

        {/* ── El año como batería: doce celdas por cargar ── */}
        <section id="calendario" className="py-20 sm:py-28">
          <Container>
            <h2 className={heading}>12 meses por desbloquear</h2>
            <p className="mt-4 max-w-2xl text-lg text-smoke">
              Lo que viene es sorpresa. Cada evento se abre en tu mapa cuando llegas y escaneas el QR.
            </p>
            <div className="mt-10 flex items-center">
              <ul className="grid flex-1 grid-cols-3 gap-2 border-4 border-bone p-2 sm:grid-cols-6 lg:grid-cols-12">
                {MONTHS.map((month) => (
                  <li key={month} className="flex min-h-24 flex-col items-center justify-center gap-2 bg-coal-soft lg:min-h-36">
                    <span className="st-title text-xl">{month}</span>
                    <Lock className="size-5 text-coin" aria-label="Bloqueado" />
                  </li>
                ))}
              </ul>
              <span aria-hidden className="h-20 w-3 shrink-0 bg-bone" />
            </div>

            <div className="relative isolate mt-16 overflow-hidden bg-coal-soft px-6 py-10 sm:px-12 sm:py-16">
              {/* Foto de la finca, desenfocada desde el archivo: el lugar aún no se revela */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://media.sonarpiano.com/ipucfb/jovenes/campamento-incognita.webp"
                alt=""
                loading="lazy"
                className="absolute inset-0 -z-10 size-full object-cover"
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-coal via-coal/85 to-coal/40" />
              <h3 className={heading}>Campamento 2027</h3>
              <p className="mt-4 max-w-xl text-lg">
                Una finca, fogata, alabanza, aventura y un encuentro con Dios que no vas a olvidar. Tu cupo empieza con tu inscripción.
              </p>
              <ul className="mt-7 grid max-w-2xl gap-2 sm:grid-cols-3">
                <LockedChip label="Fecha" />
                <LockedChip label="Lugar" />
                <LockedChip label="Inversión" />
              </ul>
              <a href="#inscripcion" className={cn(button, "mt-7 bg-coin text-coal hover:bg-bone")}>
                Quiero ir
              </a>
            </div>
          </Container>
        </section>

        {/* ── Directiva ── */}
        <section id="directiva" className="bg-bone py-20 text-coal sm:py-28">
          <Container>
            <h2 className={heading}>Ellos son tu equipo</h2>
            <p className="mt-4 max-w-2xl text-lg text-ash">
              La directiva 2027 del ministerio de jóvenes. Escríbeles, síguelos, súmate.
            </p>
            <ul className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {directiva.map((l) => (
                <LeaderCard key={l.name} leader={l} />
              ))}
            </ul>
          </Container>
        </section>

        {/* ── Inscripción ── */}
        <section id="inscripcion" className="scroll-mt-6 py-20 sm:py-28">
          <Container className="max-w-3xl">
            <h2 className={heading}>Queremos conocerte</h2>
            <p className="mt-4 text-lg text-smoke">
              Son 3 minutos. No es un examen: es para saber quién eres, qué te gusta y cómo podemos caminar contigo.
            </p>
            <div className="mt-10 border-4 border-coal-line p-5 sm:p-9">
              <RegistrationWizard />
            </div>
          </Container>
        </section>
      </main>

      <footer className="border-t border-coal-line py-8 text-smoke">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <Link href="/" className="py-2 font-semibold text-bone hover:text-coin">
            ipucfb.com
          </Link>
          <span>Jóvenes IPUC Ferrería Bariloche · Viernes 7:00 p. m.</span>
          <Link href="/jovenes/equipo" prefetch={false} className="py-2 hover:text-bone">
            Entrada del equipo
          </Link>
        </Container>
      </footer>
    </div>
  );
}
