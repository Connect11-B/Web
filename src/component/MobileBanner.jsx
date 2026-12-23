export default function MobileBanner({ icon, title, description }) {
    return <div className="mb-4 flex min-h-[84px] items-center gap-3.5 rounded-2xl bg-[#f5f1ff] px-4 py-3 md:hidden">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#eee7ff]">
            <img src={icon} alt="" className="size-7.5 object-contain" />
        </div>
        <div>
            <h1 className="text-lg leading-6 font-bold">{title}</h1>
            <p className="mt-0.5 text-xs break-keep text-[#56525c]">{description}</p>
        </div>
    </div>
}
