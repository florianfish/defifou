import { createFileRoute, Link } from '@tanstack/react-router'
import { BrandBand } from '#/components/brand-band'
import { CircleLogo } from '#/components/circle-logo'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="split">
      <BrandBand className="flex flex-1 flex-col items-center justify-center gap-2 pb-16 text-center [--rings-x:50%] [--rings-y:58%]">
        <div className="flex items-center gap-2">
          <CircleLogo className="size-9" />
          <span className="font-display text-2xl font-extrabold">{m.app_name()}</span>
        </div>
        <Illustration
          name="wave"
          priority
          className="w-60 md:w-80 lg:w-[26rem] drop-shadow-[0_10px_0_rgb(0_0_0/0.12)]"
        />
      </BrandBand>
      <div className="sheet flex flex-col gap-6 px-6 pt-8 pb-10">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6">
          <p className="text-center font-display text-2xl leading-snug font-bold text-balance lg:text-left lg:text-3xl">
            {m.home_tagline()}
          </p>
          <div className="flex flex-col gap-4">
            <Button asChild size="xl">
              <Link to="/parent">{m.home_parent()}</Link>
            </Button>
            <Button asChild size="xl" variant="sun">
              <Link to="/enfant">{m.home_child()}</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
