import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="login-container" style={{ display: "flex", justifyContent: "center", paddingTop: "4rem" }}>
      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/"
      />
    </div>
  );
}
