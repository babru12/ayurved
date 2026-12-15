export default function PagePlaceholder({ title, description = 'This section is ready to be connected to your store data.' }) {
    return (
        <section className="mx-auto w-full max-w-7xl px-5 py-12 lg:px-8">
            <h1 className="text-3xl font-semibold text-[#254C38]">{title}</h1>
            <p className="mt-3 text-sm leading-6 text-gray-600">{description}</p>
        </section>
    );
}
