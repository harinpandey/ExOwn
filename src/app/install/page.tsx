import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Install ExOwn" };

export default function InstallPage() {
  return <section className="mx-auto max-w-xl px-5 py-12">
    <p className="mb-3 text-xs font-semibold tracking-widest uppercase text-muted-foreground">Exchange. Own. Repeat.</p>
    <h1 className="mb-4 text-3xl font-bold">Install ExOwn</h1>
    <p className="mb-7 text-muted-foreground">Use ExOwn from your home screen with the same account and campus listings. No separate account is needed.</p>
    <div className="space-y-4">
      <article className="rounded-xl border border-border-subtle bg-surface p-5"><h2 className="mb-2 text-lg font-semibold">Android and desktop</h2><p className="text-sm leading-6 text-muted-foreground">Open ExOwn in a supported browser such as Chrome or Edge. Open the browser menu and choose Install app or Add to home screen if available.</p></article>
      <article className="rounded-xl border border-border-subtle bg-surface p-5"><h2 className="mb-2 text-lg font-semibold">iPhone and iPad</h2><p className="text-sm leading-6 text-muted-foreground">Open ExOwn in Safari. Tap Share, then Add to Home Screen. If the option is unavailable, you can continue using the website.</p></article>
    </div>
    <p className="my-6 text-sm text-muted-foreground">An internet connection is required for current listings, messages and account activity.</p>
    <Link href="/" className="marketplace-button inline-flex rounded-xl px-5 py-3 font-semibold">Continue to ExOwn</Link>
  </section>;
}
