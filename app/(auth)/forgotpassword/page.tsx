import { getData } from "@/lib/utils";
import IUser from "@/types/IUser";
import Forgotpassword from "@/components/ForgotpasswordForm";

export default async function Page() {
  const users: IUser[] | null = await getData('users');
  console.log(typeof users)

  return (
    <div className="h-[350px] border border-solid">
      <Forgotpassword />
    </div>
  );
}


