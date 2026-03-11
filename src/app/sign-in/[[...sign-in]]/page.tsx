import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="login-container" style={{ display: "flex", justifyContent: "center", paddingTop: "4rem" }}>
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
      />
    </div>
  );
}
