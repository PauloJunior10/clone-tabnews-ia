import { Suspense } from "react";
import LaunchConfetti from "./launch-confetti";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

async function getPublishedContentCount() {
  try {
    const response = await fetch(
      "https://www.tabnews.com.br/api/v1/contents?strategy=new&per_page=1",
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );

    if (!response.ok) return null;

    const total = response.headers.get("x-pagination-total-rows");
    if (total === null || !/^\d+$/.test(total)) return null;

    const count = Number(total);
    return Number.isSafeInteger(count) ? count : null;
  } catch {
    return null;
  }
}

async function PublishedContentCount() {
  const total = await getPublishedContentCount();

  return total !== null ? (
    <>
      <strong className={styles.count}>{total.toLocaleString("pt-BR")}</strong>
      <span>conteúdos publicados no TabNews</span>
      <small>Consultado na API pública a cada acesso.</small>
    </>
  ) : (
    <p className={styles.unavailable}>
      Não foi possível consultar o total de conteúdos agora. Tente novamente em
      instantes.
    </p>
  );
}

export default function Home() {
  return (
    <main className={styles.page}>
      <LaunchConfetti />
      <section className={styles.card} aria-labelledby="page-title">
        <span className={styles.badge}>TabNews · em desenvolvimento</span>
        <h1 id="page-title" className={styles.title}>
          Em construção
        </h1>
        <p className={styles.description}>
          Estamos neste exato momento reconstruindo o TabNews, um lugar na
          internet para quem trabalha com tecnologia e precisa consumir
          conteúdos com Valor concreto
        </p>
        <div className={styles.stat} aria-live="polite">
          <Suspense
            fallback={
              <p className={styles.unavailable} role="status">
                Consultando o total de conteúdos…
              </p>
            }
          >
            <PublishedContentCount />
          </Suspense>
        </div>
        <a className={styles.link} href="https://www.tabnews.com.br/">
          Visitar o site oficial <span aria-hidden="true">↗</span>
        </a>
      </section>
    </main>
  );
}
