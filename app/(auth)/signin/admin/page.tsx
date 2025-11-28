
import AdminSignIn from '@/components/AdminSignin'

export default async function Page() {
  // const {userType, isVerified } = await getCurrentUser()

  return (

    <div className='w-full h-[500px]'>
      <AdminSignIn  />
    </div>
  )
}
