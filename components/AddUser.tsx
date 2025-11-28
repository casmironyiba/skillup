"use client"
import React, { useState, useEffect, useRef } from 'react'
import {isPasswordThesame, resetFormFields,keyDown} from '@/lib/utils'
import Linker from '@/components/ui/linker'
import { addUser } from '@/actions/user'
import {Button} from '@/components/ui/button'

export default function AddUser() {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [comfirmPassword, setComfirmPassword] = useState('');
  const [userType, setUserType] = useState('');
  const [message, setMessage] = useState<any | HTMLElement>('');
  const [height, setHeight] = useState<number>(0);

  const messageRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const comfirmPasswordRef = useRef<HTMLInputElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const nameKeydown = keyDown(usernameRef);
  const usernameKeydown = keyDown(emailRef);
  const emailKeydown = keyDown(passwordRef);
  const passwordKeydown = keyDown(comfirmPassword);
  const comfirmPasswordKeyoown = keyDown(roleRef)
  const roleKeydown = keyDown(buttonRef);


  const handleSubmit = async (e: any) => {
    e.preventDefault();
    const response409 = <div className=''>User already exists, if you are ? <Linker href='/auth/signin/email'>Sign in</Linker> </div>

    const userInput = {
      name,
      username,
      email,
      password,
      userType
    };

    try {

      isPasswordThesame(password, comfirmPassword, setMessage);

      'use server'
      const response = await addUser(userInput);


      console.log(response)
      if (response.status === 409) {
        setMessage(response409)
      };

      if (response.success) {
        console.log("Signup success", response);
        setMessage('User created success')
        resetFormFields({ setName, setUsername, setEmail, setPassword, setComfirmPassword, setUserType, })

        return;
      };

    } catch (error: any) {
      console.log(`An error occurred ${error}`);
    }
  };

  useEffect(() => {
    nameRef.current?.focus();
    if (messageRef.current) {
      setHeight(messageRef.current.getBoundingClientRect().height)

    }

  }, [])

  return (
    <div className='mobileS:w-full mobileM:w-[400px] mobileS:h-full bg-primary-50 flex justify-center items-center'>
      <form onSubmit={handleSubmit} className='mobils:w-full mobileS:h-[450px] mobileS:bg-inherit flex mobileS:justify-between mobileS:items-center mobileS:flex-col mobileS:flex-nowrap rounded-sm mobileS:mt-[100px] tablet:mt-[45px] laptop:mt-[50px]'>
        <div className='mobileS:w-[100%] mobileS:h-[100px] flex mobileS:justify-center mobileS:items-center mobileS:flex-col mobileS:flex-nowrap'>
          <h2 className='text-black w-full border-b border-primary-500'>Add User</h2>
          <div className='w-full text-primary-50 p-1 rounded-sm' ref={messageRef}>{message}</div>
        </div>

        <div className='w-full h-[400px] p-1 bg-inherit flex justify-around items-center flex-col flex-nowrap'>
          <div className='w-full h-[30px] border-b border-black '>
            <input
              type="text"
              value={name}
              onKeyDown={nameKeydown}
              onChange={(e) => setName(e.target.value)}
              ref={nameRef}
              placeholder='Name'
              required
              className='w-full h-full rounded-sm p-1 outline-none text-black'
            />
          </div>
          <div className='w-full h-[30px] border-b border-black '>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder='Username'
              onKeyDown={usernameKeydown}
              ref={usernameRef}
              required
              className='w-full h-full rounded-sm p-1 outline-none text-black'
            />
          </div>
          <div className='w-full h-[30px] border-b border-black '>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={emailKeydown}
              placeholder='Email'
              ref={emailRef}
              required
              className='w-full h-full rounded-sm p-1 outline-none text-black'
            />
          </div>
          <div className='w-full h-[30px] border-b border-black '>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={passwordKeydown}
              placeholder='Password'
              ref={passwordRef}
              required
              className='w-full h-full rounded-sm p-1 outline-none text-black'
            />
          </div>
          <div className='w-full h-[30px] border-b border-black '>
            <input
              type="password"
              value={comfirmPassword}
              onChange={(e) => setComfirmPassword(e.target.value)}
              placeholder='Comfirm Password'
              onKeyDown={comfirmPasswordKeyoown}
              ref={comfirmPasswordRef}
              required
              className='w-full h-full rounded-sm p-1 outline-none text-black'
            />
          </div>
          <div
            className='w-full h-[35px] border-none p-1 rounded-sm bg-black '>
            <select
              required
              value={userType}
              onKeyDown={roleKeydown}
              onChange={(e) => setUserType(e.target.value)}
              ref={roleRef}
              className='w-full h-full text-primary-50 bg-inherit border-none outline-none'
            >
              <option value="" disabled>Role</option>
              <option value='admin'>Admin</option>
              <option value='instructor' >Instructor</option>
              <option value='student' >User</option>
            </select>
          </div>

          <div className='w-full h-[40px] bg-black rounded-md'>
            <Button type='submit' className='bg-blue-500 text-primary-50   ' />
          </div>
        </div>
      </form>

    </div>
  )
}
