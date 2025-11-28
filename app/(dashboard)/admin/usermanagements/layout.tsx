'use client'
import Linker from "@/components/ui/linker";
import { usePathname } from 'next/navigation';
import { TriangleAlert, User } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className='w-full h-full flex justify-start items-start flex-nowrap flex-row gap-2'>
      <div className='w-[100px] h-[100vh] bg-black'>
        <ul className='w-full h-full p-1 text-center text-[1rem] flex justify-start items-start flex-col flex-nowrap gap-3'>
          <li className={cn(
            'w-full h-[30px] flex items-center gap-2 px-2 py-1 transition-all rounded',
            pathname ==='/admin/usermanagements/users' ? 'bg-primary-50 text-black font-medium' : 'text-white hover:bg-gray-800'
          )}>

            <User size={16} />
            <Linker href='/admin/usermanagements/users'>Users</Linker>
          </li>
          <li className={cn(
            'w-full h-[30px] flex items-center gap-2 px-2 py-1 transition-all rounded',
            pathname === '/admin/usermanagements/userreports' ? 'bg-primary-50 text-black font-medium' : 'text-white hover:bg-gray-800'
          )}>
            <TriangleAlert size={16} />
            <Linker href='/admin/usermanagements/userreports'>Reports</Linker>
          </li>
        </ul>
      </div>
      <div className="w-[100%] h-full flex justify-center items-center ">{children}</div>
    </div>
  )
}
