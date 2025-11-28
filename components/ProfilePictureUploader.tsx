import Image from 'next/image'

export default function ProfilePictureUploader({
  photoURL,
}: {
  photoURL: string
}) {
  return (
    <Image
      src={photoURL || '/images/avatar.png'}
      alt="Profile"
      width={80}
      height={80}
      className="rounded-full object-cover w-20 h-20"
    />
  )
}


