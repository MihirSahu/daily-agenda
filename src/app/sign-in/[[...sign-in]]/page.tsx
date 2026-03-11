import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="login-container" style={{ display: "flex", justifyContent: "center", paddingTop: "4rem" }}>
      <SignIn />
    </div>
  );
}
