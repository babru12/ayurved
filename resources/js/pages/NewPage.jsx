import { Head } from '@inertiajs/react';

export default function NewPage() {
    return (
        <>
            <Head title="My New React Page" />
            <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 px-6 py-16 text-slate-800">
                <div className="mx-auto max-w-4xl">
                    <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-emerald-700">
                        My first React page
                    </p>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
                        Hello from React and Laravel!
                    </h1>
                    <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
                        Laravel opened this page, and React is showing what you see here.
                        This page is connected to your project through Inertia.
                    </p>

                    <section className="mt-12 grid gap-5 sm:grid-cols-3">
                        {[
                            ['1', 'Laravel', 'Receives the browser request'],
                            ['2', 'Inertia', 'Connects Laravel and React'],
                            ['3', 'React', 'Builds this page'],
                        ].map(([number, title, description]) => (
                            <article key={number} className="rounded-2xl border border-emerald-100 bg-white/80 p-6 shadow-sm">
                                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                                    {number}
                                </span>
                                <h2 className="mt-5 text-xl font-semibold">{title}</h2>
                                <p className="mt-2 text-slate-600">{description}</p>
                            </article>
                        ))}
                    </section>

                    <p className="mt-10 text-sm text-slate-500">
                        Page URL: <code className="rounded bg-white px-2 py-1">/new-page</code>
                    </p>
                </div>
            </main>
        </>
    );
}
