import React, {
  forwardRef,
  MouseEvent,
  ForwardedRef,
  ButtonHTMLAttributes,
  // useState,
  // useEffect,
} from 'react'
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
// import { deleteCookie, getCookie } from "cookies-next";

import { cn } from "@/lib/utils"
import { logoutUser } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import { CircleArrowRight, LogOut } from 'lucide-react'
import clsx from 'clsx'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase-services/firebaseConfig'
// import { getCurrentUser } from '@/actions/user';
import { ArrowLeft } from 'lucide-react';



import { useRef } from 'react';
import { logoutAction } from '@/actions/logout'; // optional typing issue

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  width?: string
  height?: string
  background?: string
  color?: string
  padding?: string
  borderRadius?: string
}

type AuthButtonProps = {
  signup?: boolean
  signin?: boolean
  adminSignin?: boolean
  adminSignup?: boolean
  forgotpassword?: boolean
  resetPassword?: boolean
  className?: string
};

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"


// const DashboardLogoutButton = React.forwardRef<
//   HTMLButtonElement,
//   React.ButtonHTMLAttributes<HTMLButtonElement>
// >((props, ref) => {
//   const router = useRouter();
//   
//   const handleLogout = async () => {
//     try {
//       console.log('🚪 DashboardLogoutButton - Starting logout process');
//       
//       // 🔧 FIX: Get userType BEFORE logging out
//       const { userType } = await getCurrentUser();
//       console.log('🚪 Current userType before logout:', userType);
//       
//       // Perform logout
//       await logoutUser();
//       console.log('🚪 Firebase logout complete');
//       
//       // Delete cookies
//       deleteCookie("token", { path: "/" });
//       deleteCookie("userType", { path: "/" });
//       deleteCookie("emailVerified", { path: "/" });
//       deleteCookie("hasSignedIn", { path: "/" });
//       deleteCookie("isActive", { path: "/" }); // 🔧 ADD: Also delete isActive cookie
//       deleteCookie("isActive", { path: "/" }); // 🔧 ADD: Also delete isActive cookie
//       console.log('🚪 Cookies cleared');
//       
//       // 🔧 FIX: Use the userType we got BEFORE logout
//       const redirectUrl = userType === 'admin' ? '/signin/admin' : '/signin/email';
//       console.log('🚪 Redirecting to:', redirectUrl);
//       
//       // 🔧 SUPER AGGRESSIVE: Try multiple redirect methods
//       console.log('🚨 ATTEMPTING REDIRECT - Current location:', window.location.href);
//       
//       try {
//         console.log('🚨 Trying window.location.replace...');
//         window.location.replace(redirectUrl);
//         
//         // Add a small delay to see if it worked
//         setTimeout(() => {
//           console.log('🚨 Redirect check - Current location after replace:', window.location.href);
//           if (window.location.pathname !== redirectUrl.replace(window.location.origin, '')) {
//             console.log('🚨 Replace failed, trying href...');
//             window.location.href = redirectUrl;
//             
//             setTimeout(() => {
//               console.log('🚨 Redirect check - Current location after href:', window.location.href);
//               if (window.location.pathname !== redirectUrl.replace(window.location.origin, '')) {
//                 console.log('🚨 Both methods failed, trying router.push...');
//                 router.push(redirectUrl);
//               }
//             }, 100);
//           }
//         }, 100);
//         
//       } catch (error) {
//         console.error('🚨 All redirect methods failed:', error);
//         // Nuclear option: reload the entire page to the signin URL
//         window.location = redirectUrl as any;
//       }
//       
//     } catch (error) {
//       console.error("🚪 Logout failed:", error);
//       
//       // 🔧 FALLBACK: If logout fails, still try to redirect
//       // Check current path to determine where to go
//       const currentPath = window.location.pathname;
//       const redirectUrl = currentPath.startsWith('/admin') ? '/signin/admin' : '/signin/email';
//       console.log('🚪 Fallback redirect to:', redirectUrl);
//       window.location.href = redirectUrl;
//     }
//   };
//
//   return (
//     <button
//       ref={ref}
//       onClick={handleLogout}
//       className="text-red-500"
//       {...props}
//     >
//       <LogOut className="mr-2 h-6 w-6" />
//       <span>Sign out</span>
//     </button>
//   );
// });
//
// DashboardLogoutButton.displayName = "DashboardLogoutButton";
// export default DashboardLogoutButton;


const DashboardLogoutButton = () => {
  const formRef = useRef<HTMLFormElement>(null);

  const handleLogout = async () => {
    try {
      const user = auth.currentUser;
      const tokenResult = await user?.getIdTokenResult();
      const userType = tokenResult?.claims.userType || 'user';
      console.log(userType)

      // Firebase logout
      await signOut(auth);
      // window.location.replace = userType === "admin" ? "/signin/admin" : "/signin/email";
window.location.replace('/signin/admin');

      // Set the userType in a hidden input
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'userType';
      input.value = userType;
      formRef.current?.appendChild(input);

      // Submit form to server action
      formRef.current?.requestSubmit();
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  return (
    <>
      <form action={logoutAction} ref={formRef} />
      <button onClick={handleLogout} className="text-red-500">
        <LogOut className="mr-2 h-6 w-6" />
        <span>Sign out</span>
      </button>
    </>
  );
};

export default DashboardLogoutButton;


// const DashboardLogoutButton = React.forwardRef<
//   HTMLButtonElement,
//   React.ButtonHTMLAttributes<HTMLButtonElement>
// >((props, ref) => {
//   const [pathname, setPathname] = useState('')
//   const router = useRouter();
//
//
//   const handleLogout = async () => {
//     try {
//       await logoutUser();
//
//       // Delete cookies
//       deleteCookie("token", { path: "/" });
//       deleteCookie("userType", { path: "/" });
//       deleteCookie("emailVerified", { path: "/" });
//       deleteCookie("hasSignedIn", { path: "/" });
//
//       // Determine user type based on URL
//       if (pathname.includes("/admin")) {
//         router.push("/signin/admin");
//       } else {
//         router.push("/signin/email");
//       }
//     } catch (error) {
//       console.error("Logout failed:", error);
//     }
//   };
//   useEffect(() => {
//     if (typeof window !== "undefined") {
//       setPathname(window.location.pathname);
//     }
//   }, []);
//
//   return (
//     <button
//       ref={ref}
//       onClick={handleLogout}
//       className="text-red-500"
//       {...props}
//     >
//       <LogOut className="mr-2 h-6 w-6" />
//       <span>Sign out</span>
//     </button>
//   );
// });
//
// DashboardLogoutButton.displayName = "DashboardLogoutButton";
//
// export default DashboardLogoutButton;

const AuthButton = React.forwardRef<HTMLButtonElement, AuthButtonProps>(
  (
    {
      signup,
      signin,
      adminSignin,
      adminSignup,
      forgotpassword,
      resetPassword,
      className,
      ...rest
    },
    ref
  ) => {
    let label = 'Sign Up'

    if (signin) label = 'Sign In'
    else if (adminSignin) label = 'Admin Sign In'
    else if (adminSignup) label = 'Admin Sign Up'
    else if (forgotpassword) label = 'Send'
    else if (resetPassword) label = 'Reset Password'

    return (
      <button
        type="submit"
        ref={ref}
        className={clsx(
          'w-full h-full bg-[#007BFF] text-white rounded-md text-base font-medium flex items-center justify-center gap-2',
          className
        )}
        {...rest}
      >
        {label}
        <CircleArrowRight size={16} />
      </button>
    )
  }
)

AuthButton.displayName = 'AuthButton'


const NavbarLogoutButton = forwardRef<HTMLButtonElement, Props>(
  ({ className = '', onClick, ...rest }, ref: ForwardedRef<HTMLButtonElement>) => {
    const router = useRouter()

    const handleLogout = async (e: MouseEvent<HTMLButtonElement>) => {
      if (onClick) onClick(e)
      try {
        await signOut(auth)
        router.push('/auth/signin/email')
      } catch (error) {
        console.error('Error logging out:', error)
      }
    }

    return (
      <button
        ref={ref}
        onClick={handleLogout}
        className={cn('w-[50px] h-full text-sm text-white hover:bg-red-600 rounded-md transition-colors duration-300', className)}
        {...rest}
      >
        Logout
      </button>
    )
  }
)

NavbarLogoutButton.displayName = 'NavbarLogoutButton'



type GobackProps = ButtonHTMLAttributes<HTMLButtonElement>;

const GoBackButton = forwardRef<HTMLButtonElement, GobackProps>(
  ({ className = '', children, ...props }, ref) => {
    const router = useRouter();

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => router.back()}
        className={`flex items-center gap-2 px-4 py-2 rounded hover:bg-gray-100 transition ${className}`}
        {...props}
      >
        <ArrowLeft className="w-4 h-4" />
        {children}
      </button>
    );
  }
);

GoBackButton.displayName = 'GoBackButton';


export { Button, buttonVariants, DashboardLogoutButton, AuthButton, NavbarLogoutButton,GoBackButton }
