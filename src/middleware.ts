import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/disease(.*)',
  '/api/disease(.*)',
])

export default clerkMiddleware((auth, request) => {
  if (isPublicRoute(request)) {
    return
  }

  auth().protect()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes; public exemptions are handled in middleware logic above
    '/(api|trpc)(.*)',
    '/trpc(.*)',
  ],
}