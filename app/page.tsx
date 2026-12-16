import { connection } from "next/server";
import { HallLogo } from "./brand";
import Wizard from "./wizard";

export default async function WeddingPage() {
  // Read the deployment's public submission path at request time.
  await connection();
  const submissionPath = process.env.WEDDING_SUBMISSION_PATH?.trim() || null;

  return (
    <main className="sheet mx-auto flex w-full flex-col bg-white">
      <HallLogo />
      <Wizard submissionPath={submissionPath} />
    </main>
  );
}
