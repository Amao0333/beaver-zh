import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import React, { useState, useEffect, useCallback } from 'react'
import { credentials } from '@beaver/agent-core/transport/credentials';
import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { isProfileLoadedAtom } from '../../atoms/profile'
import {
  authMethodAtom,
  loginStepAtom,
  loginEmailAtom,
  loginPasswordAtom,
  loginErrorAtom,
  loginLoadingAtom,
  otpResendCountdownAtom,
  isWaitingForProfileAtom,
  resetLoginFormAtom,
  setAuthMethodAtom,
} from '../../atoms/auth'
import { OTPVerification } from '@beaver/agent-ui/auth/OTPVerification'
import { sendOTP, verifyOTP, getErrorMessage, getOTPErrorMessage, isServiceUnavailableError, SERVICE_UNAVAILABLE_MESSAGE } from '@beaver/agent-core/transport/otp'
import { getPref, setPref } from '../../../src/utils/prefs'
import { logger } from '@beaver/agent-core/platform/logger'
import { performAccountSwitchAtom } from '../../atoms/accountSwitch'
import { uiText } from "../../../src/utils/uiText"

interface SignInFormProps {
  setErrorMsg: (errorMsg: string | null) => void;
  emailInputRef?: React.RefObject<HTMLInputElement>;
}

export default function SignInForm({ setErrorMsg, emailInputRef }: SignInFormProps) {
    const surfaceWindow = useSurfaceWindow();
  // Shared atoms for login form state
  const [email, setEmail] = useAtom(loginEmailAtom)
  const [password, setPassword] = useAtom(loginPasswordAtom)
  const [isLoading, setIsLoading] = useAtom(loginLoadingAtom)
  const [error, setError] = useAtom(loginErrorAtom)
  const [authMethod] = useAtom(authMethodAtom)
  const setAuthMethod = useSetAtom(setAuthMethodAtom)
  const [step, setStep] = useAtom(loginStepAtom)
  const [resendCountdown, setResendCountdown] = useAtom(otpResendCountdownAtom)
  const [isWaitingForProfile, setIsWaitingForProfile] = useAtom(isWaitingForProfileAtom)
  const resetLoginForm = useSetAtom(resetLoginFormAtom)
  const performAccountSwitch = useSetAtom(performAccountSwitchAtom)
  
  // Store the associated email at mount time for error messages
  const [associatedEmail] = useState<string | undefined>(() => getPref("userEmail"))
  const isProfileLoaded = useAtomValue(isProfileLoadedAtom)

  const PROFILE_LOAD_TIMEOUT = 10000; // 10 second timeout

  // Handle initial focus and email prefill
  useEffect(() => {
    if (associatedEmail) {
      setEmail(associatedEmail);
    } else {
      emailInputRef?.current?.focus();
    }
  }, [emailInputRef, associatedEmail]);

  // Add timeout for profile loading
  useEffect(() => {
    if (isWaitingForProfile) {
      const timeout = setTimeout(() => {
        if (!isProfileLoaded) {
          logger('SignInForm: profile load timed out, signing out', 2);
          const errorMessage = uiText('Failed to load profile data. Try again later.', '无法加载个人资料数据，请稍后重试。');
          setError(errorMessage);
          setErrorMsg(errorMessage);
          credentials.signOut();
          setIsWaitingForProfile(false);
          setIsLoading(false);
        }
      }, PROFILE_LOAD_TIMEOUT);

      return () => clearTimeout(timeout);
    }
  }, [isWaitingForProfile, isProfileLoaded, setErrorMsg]);

  // Handle successful profile loading
  useEffect(() => {
    if (isWaitingForProfile && isProfileLoaded) {
      logger('SignInForm: profile loaded successfully, clearing waiting state');
      setIsWaitingForProfile(false);
      setIsLoading(false);
    }
  }, [isWaitingForProfile, isProfileLoaded]);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown(resendCountdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCountdown])

  /**
   * If a previous account is signed in here and the entered email differs,
   * confirm with the user before clearing local Beaver settings. Returns true
   * if auth should proceed (no switch needed, or switch confirmed); false if
   * the user cancelled and the form should stay put.
   */
  const confirmAccountSwitchIfNeeded = useCallback((): boolean => {
    const storedUserEmail = getPref("userEmail");
    if (!storedUserEmail || storedUserEmail.toLowerCase() === email.toLowerCase()) {
      return true;
    }
    const buttonIndex = Zotero.Prompt.confirm({
      window: surfaceWindow,
      title: uiText("Switch Beaver account?", "切换 Beaver 账号？"),
      text: uiText(
        `This Zotero is currently associated with ${storedUserEmail}.\n\n` +
        `Continuing will remove the saved API keys for that account. ` +
        `Your custom prompts, actions, instructions, and ` +
        `other configurations are preserved on this device.`,
        `此 Zotero 当前关联到 ${storedUserEmail}。\n\n` +
        `继续将删除该账号保存的 API 密钥。` +
        `你的自定义提示词、快捷操作、指令和其他配置将保留在此设备上。`,
      ),
      button0: uiText("Switch Account", "切换账号"),
      button1: Zotero.Prompt.BUTTON_TITLE_CANCEL,
      defaultButton: 1,
    });
    if (buttonIndex !== 0) return false;
    logger(`SignInForm: account switch confirmed (${storedUserEmail} -> ${email})`, 2);
    performAccountSwitch();
    return true;
  }, [email, performAccountSwitch])

  // Handle email code sign-in
  const handleSendEmailCode = useCallback(async () => {
    if (!email) {
      setError(uiText('Please enter your email address', '请输入你的邮箱地址'))
      return
    }

    if (!confirmAccountSwitchIfNeeded()) return;

    setIsLoading(true)
    setError(null)

    try {
      await sendOTP(email, { shouldCreateUser: false })
      setAuthMethod('code')
      setStep('otp')
      setResendCountdown(60)
    } catch (error) {
      const msg = isServiceUnavailableError(error)
        ? uiText(SERVICE_UNAVAILABLE_MESSAGE, '服务暂时不可用，请稍后重试。')
        : getErrorMessage(error) ?? uiText('Failed to send verification code', '发送验证码失败')
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [email, setErrorMsg, confirmAccountSwitchIfNeeded])

  // Handle OTP verification
  const handleVerifyOTP = useCallback(async (otpCode: string) => {
    setIsLoading(true)
    setError(null)
    setErrorMsg(null)

    try {
      await verifyOTP(email, otpCode, 'email')
      // Which method to offer first next time. Written here rather than inside
      // the shared code screen: the preference is this client's, and the screen
      // does not know it was reached from the email-code path rather than from
      // another flow that also verifies a code.
      setPref("authMethod", "otp")
      logger('SignInForm: OTP verification succeeded, waiting for profile');
      // Wait for useProfileSync to fetch the profile; the userEmail sentinel
      // is persisted there once the profile fetch succeeds.
      setIsWaitingForProfile(true);
      // isLoading will be set to false when profile loads or timeout occurs
    } catch (error) {
      const reason = getOTPErrorMessage(error)
      const errorMessage = uiText(reason, ({
        [SERVICE_UNAVAILABLE_MESSAGE]: '服务暂时不可用，请稍后重试。',
        'Invalid code': '验证码无效。',
        'Code expired. Please request a new one.': '验证码已过期，请重新获取。',
        'Too many attempts. Please try again later.': '尝试次数过多，请稍后重试。',
        'Verification failed': '验证失败。',
      } as Record<string, string>)[reason] ?? reason)
      logger(`SignInForm: OTP verification failed: ${errorMessage}`, 2);
      setError(errorMessage)
      setErrorMsg(errorMessage)
      setIsLoading(false)
      throw error // Re-throw to let OTPVerification component handle UI feedback
    }
  }, [email, setErrorMsg])

  // Handle resend OTP
  const handleResendOTP = useCallback(async () => {
    if (resendCountdown > 0) return
    await handleSendEmailCode()
  }, [handleSendEmailCode, resendCountdown])

  // Handle password sign-in
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!confirmAccountSwitchIfNeeded()) return;

    setIsLoading(true)
    setError(null)
    setErrorMsg(null)

    try {
      const { data, error } = await credentials.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        logger('SignInForm: password sign-in succeeded, waiting for profile');
        // Wait for useProfileSync to fetch the profile; the userEmail sentinel
        // is persisted there once the profile fetch succeeds.
        setIsWaitingForProfile(true);
        // isLoading will be set to false when profile loads or timeout occurs
      }
    } catch (error: unknown) {
      const fallback = uiText('An error occurred during login', '登录时发生错误')
      const errorMessage = isServiceUnavailableError(error)
        ? uiText(SERVICE_UNAVAILABLE_MESSAGE, '服务暂时不可用，请稍后重试。')
        : getErrorMessage(error) ?? fallback
      logger(`SignInForm: password sign-in failed: ${errorMessage}`, 2);
      setError(errorMessage)
      setErrorMsg(errorMessage)
      setIsLoading(false)
    }
  }

  // Handle forgot password - redirect to webapp
  const handleForgotPassword = () => {
    const baseUrl = process.env.WEBAPP_BASE_URL?.replace(/\/$/, '') || ''
    const params = new URLSearchParams({
      'forgot-password': 'true'
    })
    
    if (email) {
      params.set('email', email)
    }
    
    Zotero.launchURL(`${baseUrl}/login?${params.toString()}`)
  }

  // Reset to initial state
  const resetToInitial = () => {
    resetLoginForm()
  }

  // Show loading while waiting for profile
  if (isWaitingForProfile) {
    return (
      <div className="text-center webapp-space-y-3">
        <div className="webapp-spinner webapp-mx-auto"></div>
        <p className="text-sm font-color-secondary">{uiText('Setting up your account...', '正在设置你的账号...')}</p>
      </div>
    )
  }

  // Render OTP verification
  if (step === 'otp' && authMethod === 'code') {
    return (
      <OTPVerification
        email={email}
        onVerify={handleVerifyOTP}
        onResend={handleResendOTP}
        onChangeEmail={resetToInitial}
        error={error}
        isLoading={isLoading}
        resendCountdown={resendCountdown}
        title={uiText("Check your email", "查收邮箱")}
        description={uiText(`We sent a 6-digit code to ${email}`, `我们已向 ${email} 发送了 6 位验证码`)}
      />
    )
  }

  // If we are in OTP step but not in code method, reset to initial
  if (step === 'otp' && authMethod !== 'code') {
    resetToInitial();
    return null;
  }

  // Render main login form
  return (
    <div className="webapp-space-y-6">
      {/* Initial login form with email and method selection */}
      {(authMethod === 'initial' || (authMethod === 'code' && step === 'method-selection')) && (
        <form onSubmit={(e) => {
          e.preventDefault()
          handleSendEmailCode()
        }} className="webapp-space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium font-color-primary mb-2">
              {uiText('Email address', '邮箱地址')}
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(null)
                setErrorMsg(null)
              }}
              required
              className="webapp-input"
              placeholder={uiText("Enter your email", "请输入邮箱地址")}
              ref={emailInputRef}
            />
            {error && (
              <p className='text-xs font-color-red mt-2'>
                {error == 'Signups not allowed for otp'
                  ? <span>{uiText('Invalid email address. Signup ', '邮箱地址无效。请')}<span className="text-link-red cursor-pointer" onClick={() => Zotero.launchURL(process.env.WEBAPP_BASE_URL + '/join')}>{uiText('here', '在此注册')}</span>{uiText('.', '。')}</span>
                  : error}
              </p>
            )}
          </div>

          <div className="webapp-space-y-3 display-flex flex-col items-center">
            <button
              type="submit"
              disabled={!email || isLoading}
              className="webapp-btn webapp-btn-primary"
            >
              {isLoading && <div className="webapp-spinner"></div>}
              {isLoading ? uiText('Sending...', '发送中...') : uiText('Send code to email', '发送验证码到邮箱')}
            </button>
            <div className="text-center webapp-space-y-3">
                <button
                    type="button"
                    onClick={() => {
                      setAuthMethod('password')
                      setError(null)
                      setErrorMsg(null)
                    }}
                    disabled={isLoading}
                    className="text-link-muted text-sm"
                >
                    {uiText('Use password', '使用密码登录')}
                </button>
              </div>
          </div>
        </form>
      )}

      {/* Password authentication */}
      {authMethod === 'password' && (
        <div className="webapp-space-y-5">
          <div>
            <label htmlFor="email-password" className="block text-sm font-medium font-color-primary mb-2">
              {uiText('Email address', '邮箱地址')}
            </label>
            <input
              id="email-password"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError(null)
                setErrorMsg(null)
              }}
              required
              className="webapp-input"
              placeholder={uiText("Enter your email", "请输入邮箱地址")}
            />
            {error && (
              <p className='text-xs font-color-red mt-2'>
                {error}
              </p>
            )}
          </div>

          <form onSubmit={handlePasswordSubmit} className="webapp-space-y-6">
            <div>
              <label htmlFor="password" className="block text-sm font-medium font-color-primary mb-2">
                {uiText('Password', '密码')}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="webapp-input"
                placeholder={uiText("Enter your password", "请输入密码")}
                autoFocus
              />
            </div>
            
            <button
              type="submit"
              onClick={() => setAuthMethod('password')}
              disabled={isLoading}
              className="webapp-btn webapp-btn-primary"
            >
              {isLoading && <div className="webapp-spinner"></div>}
              {isLoading ? uiText('Signing in...', '登录中...') : uiText('Sign in', '登录')}
            </button>
            
            <div className="text-center webapp-space-y-3">
              <button
                type="button"
                onClick={resetToInitial}
                disabled={isLoading}
                className="text-link-muted text-sm"
              >
                {uiText('Sign in with email code', '使用邮箱验证码登录')}
              </button>
              <div>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isLoading}
                  className="text-link-muted text-sm"
                >
                  {uiText('Forgot password?', '忘记密码？')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Additional links */}
      {!isWaitingForProfile && (
        <div className="mt-8 text-center">
            <p className="font-color-secondary">
                {uiText('Don\'t have an account? ', '还没有账号？')}{' '}
                <span
                    onClick={() => Zotero.launchURL(process.env.WEBAPP_BASE_URL + '/join')}
                    className="text-link font-medium"
                >
                    {uiText('Get started', '开始使用')}
                </span>
            </p>
        </div>
      )}
    </div>
  )
}
