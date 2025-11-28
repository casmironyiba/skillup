import React, { forwardRef } from 'react';
import Link from 'next/link';

interface AlreadyHaveAnAccountProps {
  admin?: boolean;
}

const AlreadyHaveAnAccount = forwardRef<HTMLDivElement, AlreadyHaveAnAccountProps>(
  ({ admin }, ref) => {
    return (
      <div
        ref={ref}
        className="w-[95%] h-full bg-inherit flex flex-row flex-nowrap items-center justify-start gap-[10px] tablet:w-[80%] text-[0.8rem]"
      >
        Already have an account?{' '}
        <Link
          href={admin ? '/signin/admin' : '/signin/email'}
          className="no-underline text-red-500"
        >
          Sign In
        </Link>
      </div>
    );
  }
);

AlreadyHaveAnAccount.displayName = 'AlreadyHaveAnAccount';

export default AlreadyHaveAnAccount;

