import { Project } from "@/interfaces/project.interface";

export const GEOMASTER: Project = {
  slug: "geomaster",
  title: "GEOMASTER — How ChatGPT, Gemini and Claude Talk About Your Brand",
  titleGerman: "GEOMASTER — Wie ChatGPT, Gemini und Claude über deine Marke sprechen",
  titleSpanish: "GEOMASTER — Cómo hablan de tu marca ChatGPT, Gemini y Claude",
  projectType: "Professional",
  description:
    "My multilingual GEO (Generative Engine Optimization) SaaS for Swiss and DACH companies: it measures how often AI assistants name a brand, with confidence intervals, and recommends what to fix. Java 25 + Spring Boot core, Next.js web, three LLM APIs in production.",
  descriptionGerman:
    "Mein mehrsprachiges GEO-SaaS (Generative Engine Optimization) für Unternehmen in der Schweiz und im DACH-Raum: Es misst mit Konfidenzintervallen, wie oft KI-Assistenten eine Marke nennen, und empfiehlt, was zu verbessern ist. Core in Java 25 + Spring Boot, Web in Next.js, drei LLM-APIs in Produktion.",
  descriptionSpanish:
    "Mi SaaS multilingüe de GEO (Generative Engine Optimization) para empresas de Suiza y la región DACH: mide con intervalos de confianza cuántas veces los asistentes de IA nombran una marca y recomienda qué corregir. Core en Java 25 + Spring Boot, web en Next.js y tres APIs de LLM en producción.",
  images: [
    "/geomaster-cover.webp",
    "/geomaster-dashboard.webp",
    "/geomaster-axes.webp",
    "/geomaster-scan.webp",
    "/geomaster-recommendations.webp",
    "/geomaster-evidence.webp",
    "/geomaster-pricing.webp",
    "/geomaster-architecture.webp",
    "/geomaster-pipeline.webp",
    "/geomaster-delivery.webp",
  ],
  tags: [
    "Java 25",
    "Spring Boot 4",
    "Next.js 16",
    "TypeScript",
    "Tailwind v4",
    "Postgres 17",
    "pgvector",
    "Flyway",
    "OpenAI API",
    "Gemini API",
    "Claude API",
    "RAG",
    "Better Auth",
    "Stripe",
    "next-intl",
    "OpenTelemetry",
    "Langfuse",
    "Testcontainers",
    "Playwright",
    "Turborepo",
    "Fly.io",
    "Vercel",
    "Neon",
    "GitHub Actions",
    "Claude Code",
  ],
  fullDescription: `<strong>GEOMASTER</strong> measures how ChatGPT, Gemini and Claude talk about a brand, and helps to fix what they get wrong. It is a real SaaS that I build alone under my own company, live in production since November 2026 and in closed beta since December, with the public launch planned for February 2027.


    <h3 className="text-xl"><strong>Why it exists</strong></h3>
    - When someone asks an AI assistant for a recommendation, the answer names two or three brands and the decision is often made right there. A brand that is not named drops out of the conversation, and has no reliable way to find out
    - <strong>Answers are not deterministic</strong>: one query is an anecdote, not a data point. GEOMASTER treats every answer as a sample and publishes every metric with a 95 % confidence interval
    - <strong>Visibility depends on language and place</strong>. In Switzerland the same business competes in German, French and English, so language, country and region are parameters of every measurement
    - My first customer is my own snowboard school, Ride Flumserberg, and I use it with my freelance clients to prove with numbers that the work improved their visibility


    <h3 className="text-xl"><strong>The product</strong></h3>
    - <strong>Weekly scans</strong>: the customer's prompts are asked to the three engines with web search on, in several languages. One real scan is 90 prompts and 540 answers
    - <strong>GEO Score</strong>: a weighted average of five axes (presence, prominence, share of voice, authority and a technical site audit) over a rolling window of four scans. Breakdowns with fewer than 30 answers show "insufficient data" instead of a number
    - <strong>Recommendations with literal evidence</strong>: each one quotes what the engines actually answered, gives a range of potential points instead of an optimistic ceiling, and is checked again on the next scan
    - <strong>Public site in four languages</strong> (EN, DE, FR, ES) with pricing in CHF and EUR, a blog, comparison pages and a free check


    <h3 className="text-xl"><strong>Engineering</strong></h3>
    - Two deployables in one monorepo: <strong>Next.js 16</strong> owns UI, auth, billing and content; a <strong>Java 25 + Spring Boot 4</strong> core owns scans, extraction, scoring, agents and RAG
    - <strong>Three LLM vendors behind one interface</strong>: my own provider layer over the official SDKs (OpenAI Responses with web search, Gemini with Google Search grounding, Claude with web search). Every call records model, tokens, searches and real cost
    - <strong>Job queue in Postgres</strong> (FOR UPDATE SKIP LOCKED with leases) instead of Kafka or Redis, idempotent scan units, and a semaphore and circuit breaker per provider, so one engine down never blocks the other two
    - <strong>Extractor evals as a CI gate</strong>: precision of at least 95 % and recall of at least 90 % on 131 labelled answers in four languages
    - <strong>Budget guard</strong>: the business has a hard ceiling of CHF 400 a month in losses, and every scan is planned against it
    - Postgres 17 with pgvector on Neon, Vercel and Fly.io, all in Frankfurt so the data stays in the EU (Swiss nDSG and GDPR); traces with OpenTelemetry and Langfuse


    <h3 className="text-xl"><strong>How it is built</strong></h3>
    One person, about ten hours a week, <strong>AI-first with Claude Code</strong>. I decide what gets built and why: a PRD, 20 architecture decision records and a spec per feature. Agents implement one spec task per pull request, and CI decides what merges (tests against a real Postgres, contract drift, Lighthouse budgets and the extractor evals). An earlier process with an automated review agent blocked more than it helped, so I replaced it and kept the superseded decision in the repository on purpose.


    <h3 className="text-xl"><strong>What it means to me</strong></h3>
    GEO is the new SEO, and I wanted to learn two things in depth: handling uncertain, non-deterministic results with proper statistics, and working with the three most used LLM APIs behind one layer. The repository is public, with the architecture report, the decisions and the specs.`,
  fullDescriptionGerman: `<strong>GEOMASTER</strong> misst, wie ChatGPT, Gemini und Claude über eine Marke sprechen, und hilft zu korrigieren, was sie falsch darstellen. Es ist ein echtes SaaS, das ich allein unter meiner eigenen Firma baue: seit November 2026 in Produktion, seit Dezember in der geschlossenen Beta, der öffentliche Start ist für Februar 2027 geplant.


    <h3 className="text-xl"><strong>Warum es das gibt</strong></h3>
    - Wer einen KI-Assistenten nach einer Empfehlung fragt, bekommt zwei oder drei Marken genannt, und oft fällt die Entscheidung genau dort. Eine Marke, die nicht genannt wird, fällt aus dem Gespräch heraus und kann das bisher nicht zuverlässig feststellen
    - <strong>Antworten sind nicht deterministisch</strong>: Eine einzelne Abfrage ist eine Anekdote, kein Datenpunkt. GEOMASTER behandelt jede Antwort als Stichprobe und zeigt jede Kennzahl mit einem 95-%-Konfidenzintervall
    - <strong>Sichtbarkeit hängt von Sprache und Ort ab</strong>. In der Schweiz konkurriert dasselbe Unternehmen auf Deutsch, Französisch und Englisch, deshalb sind Sprache, Land und Region Parameter jeder Messung
    - Mein erster Kunde ist meine eigene Snowboardschule Ride Flumserberg, und bei meinen Freelance-Kunden belege ich damit in Zahlen, dass die Arbeit ihre Sichtbarkeit verbessert hat


    <h3 className="text-xl"><strong>Das Produkt</strong></h3>
    - <strong>Wöchentliche Scans</strong>: Die Prompts des Kunden werden den drei Engines mit aktivierter Websuche in mehreren Sprachen gestellt. Ein realer Scan umfasst 90 Prompts und 540 Antworten
    - <strong>GEO Score</strong>: ein gewichteter Durchschnitt aus fünf Achsen (Präsenz, Prominenz, Share of Voice, Autorität und ein technisches Website-Audit) über ein rollierendes Fenster von vier Scans. Auswertungen mit weniger als 30 Antworten zeigen «zu wenig Daten» statt einer Zahl
    - <strong>Empfehlungen mit wörtlichen Belegen</strong>: Jede zitiert, was die Engines tatsächlich geantwortet haben, nennt eine Spanne möglicher Punkte statt einer optimistischen Obergrenze und wird beim nächsten Scan überprüft
    - <strong>Öffentliche Website in vier Sprachen</strong> (EN, DE, FR, ES) mit Preisen in CHF und EUR, Blog, Vergleichsseiten und einem kostenlosen Check


    <h3 className="text-xl"><strong>Engineering</strong></h3>
    - Zwei Deployables in einem Monorepo: <strong>Next.js 16</strong> für UI, Auth, Billing und Inhalte; ein Core in <strong>Java 25 + Spring Boot 4</strong> für Scans, Extraktion, Scoring, Agenten und RAG
    - <strong>Drei LLM-Anbieter hinter einer Schnittstelle</strong>: eine eigene Provider-Schicht über den offiziellen SDKs (OpenAI Responses mit Websuche, Gemini mit Google Search Grounding, Claude mit Websuche). Jeder Aufruf speichert Modell, Tokens, Suchanfragen und die realen Kosten
    - <strong>Job-Queue in Postgres</strong> (FOR UPDATE SKIP LOCKED mit Leases) statt Kafka oder Redis, idempotente Scan-Einheiten sowie Semaphore und Circuit Breaker pro Anbieter, damit ein ausgefallener Anbieter die anderen zwei nie blockiert
    - <strong>Extraktor-Evals als CI-Gate</strong>: Precision von mindestens 95 % und Recall von mindestens 90 % auf 131 gelabelten Antworten in vier Sprachen
    - <strong>Budget Guard</strong>: Das Geschäft hat eine harte Verlustgrenze von CHF 400 pro Monat, und jeder Scan wird dagegen geplant
    - Postgres 17 mit pgvector auf Neon, Vercel und Fly.io, alles in Frankfurt, damit die Daten in der EU bleiben (Schweizer nDSG und DSGVO); Traces mit OpenTelemetry und Langfuse


    <h3 className="text-xl"><strong>Wie es gebaut wird</strong></h3>
    Eine Person, rund zehn Stunden pro Woche, <strong>AI-first mit Claude Code</strong>. Ich entscheide, was gebaut wird und warum: ein PRD, 20 Architecture Decision Records und eine Spec pro Feature. Agenten setzen pro Pull Request eine Spec-Aufgabe um, und die CI entscheidet, was gemergt wird (Tests gegen ein echtes Postgres, Contract Drift, Lighthouse-Budgets und die Extraktor-Evals). Ein früherer Prozess mit einem automatischen Review-Agenten hat mehr blockiert als geholfen; ich habe ihn ersetzt und die abgelöste Entscheidung bewusst im Repository belassen.


    <h3 className="text-xl"><strong>Was es mir bedeutet</strong></h3>
    GEO ist das neue SEO, und ich wollte zwei Dinge gründlich lernen: mit unsicheren, nicht deterministischen Ergebnissen statistisch sauber umzugehen und mit den drei meistgenutzten LLM-APIs hinter einer Schicht zu arbeiten. Das Repository ist öffentlich, mit Architekturbericht, Entscheidungen und Specs.`,
  fullDescriptionSpanish: `<strong>GEOMASTER</strong> mide cómo hablan de una marca ChatGPT, Gemini y Claude, y ayuda a corregir lo que cuentan mal. Es un SaaS real que construyo yo solo desde mi propia empresa: en producción desde noviembre de 2026, en beta cerrada desde diciembre y con el lanzamiento público previsto para febrero de 2027.


    <h3 className="text-xl"><strong>Por qué existe</strong></h3>
    - Cuando alguien pide una recomendación a un asistente de IA, la respuesta nombra dos o tres marcas y muchas veces la decisión se toma ahí mismo. La marca que no aparece se queda fuera de la conversación, y hoy no tiene una forma fiable de saberlo
    - <strong>Las respuestas no son deterministas</strong>: una consulta es una anécdota, no un dato. GEOMASTER trata cada respuesta como una muestra y publica cada métrica con su intervalo de confianza del 95 %
    - <strong>La visibilidad depende del idioma y del lugar</strong>. En Suiza un mismo negocio compite en alemán, francés e inglés, así que idioma, país y región son parámetros de cada medición
    - Mi primer cliente es mi propia escuela de snowboard, Ride Flumserberg, y lo uso con mis clientes como freelance para demostrar con números que el trabajo ha mejorado su visibilidad


    <h3 className="text-xl"><strong>El producto</strong></h3>
    - <strong>Escaneos semanales</strong>: los prompts del cliente se preguntan a los tres motores con la búsqueda web activada y en varios idiomas. Un escaneo real son 90 prompts y 540 respuestas
    - <strong>GEO Score</strong>: una media ponderada de cinco ejes (presencia, prominencia, cuota de voz, autoridad y una auditoría técnica del sitio) sobre una ventana móvil de cuatro escaneos. Los desgloses con menos de 30 respuestas muestran «datos insuficientes» en lugar de un número
    - <strong>Recomendaciones con evidencia literal</strong>: cada una cita lo que los motores respondieron de verdad, da un rango de puntos posibles en lugar de un techo optimista y se comprueba en el siguiente escaneo
    - <strong>Web pública en cuatro idiomas</strong> (EN, DE, FR, ES) con precios en CHF y EUR, blog, páginas comparativas y una comprobación gratuita


    <h3 className="text-xl"><strong>Ingeniería</strong></h3>
    - Dos desplegables en un monorepo: <strong>Next.js 16</strong> se ocupa de la interfaz, la autenticación, la facturación y el contenido; un core en <strong>Java 25 + Spring Boot 4</strong>, de los escaneos, la extracción, la puntuación, los agentes y el RAG
    - <strong>Tres proveedores de LLM detrás de una sola interfaz</strong>: una capa propia sobre los SDK oficiales (OpenAI Responses con búsqueda web, Gemini con Google Search grounding y Claude con búsqueda web). Cada llamada guarda modelo, tokens, búsquedas y coste real
    - <strong>Cola de trabajos en Postgres</strong> (FOR UPDATE SKIP LOCKED con leases) en lugar de Kafka o Redis, unidades de escaneo idempotentes, y un semáforo y un circuit breaker por proveedor, para que la caída de un motor nunca bloquee a los otros dos
    - <strong>Evals del extractor como requisito de CI</strong>: precisión de al menos el 95 % y recall de al menos el 90 % sobre 131 respuestas etiquetadas en cuatro idiomas
    - <strong>Control de presupuesto</strong>: el negocio tiene un tope estricto de 400 CHF de pérdidas al mes, y cada escaneo se planifica contra él
    - Postgres 17 con pgvector en Neon, Vercel y Fly.io, todo en Fráncfort para que los datos se queden en la UE (nDSG suiza y RGPD); trazas con OpenTelemetry y Langfuse


    <h3 className="text-xl"><strong>Cómo se construye</strong></h3>
    Una persona, unas diez horas a la semana, <strong>AI-first con Claude Code</strong>. Yo decido qué se construye y por qué: un PRD, 20 registros de decisiones de arquitectura y una spec por funcionalidad. Los agentes implementan una tarea de la spec por pull request, y la CI decide qué se fusiona (tests contra un Postgres real, deriva del contrato, presupuestos de Lighthouse y los evals del extractor). Un proceso anterior con un agente de revisión automática bloqueaba más de lo que ayudaba, así que lo sustituí y dejé a propósito la decisión descartada en el repositorio.


    <h3 className="text-xl"><strong>Lo que significa para mí</strong></h3>
    El GEO es el nuevo SEO, y quería aprender a fondo dos cosas: tratar resultados inciertos y no deterministas con estadística de verdad, y trabajar con las tres APIs de LLM más usadas detrás de una sola capa. El repositorio es público, con el informe de arquitectura, las decisiones y las specs.`,
  externalUrl: "https://geo-masterizer.com",
  gitHubUrl: "https://github.com/franciscojgonzalezfernandez-lgtm/geomaster",
  releaseDate: "24-11-2026",
};
