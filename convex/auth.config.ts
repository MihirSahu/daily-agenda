export default {
  providers: [
    {
      domain: process.env.CLERK_FRONTEND_API_URL,
      applicationID: "convex",
    },
  ],
};

// Note: CLERK_FRONTEND_API_URL is a Convex server environment variable.
// Set it separately for each Convex deployment:
//   Dev:  npx convex env set CLERK_FRONTEND_API_URL <dev-clerk-url>
//   Prod: npx convex env set CLERK_FRONTEND_API_URL <prod-clerk-url> --prod
