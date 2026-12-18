import { redirect } from 'next/navigation';

/** `/hrm` has no page of its own; the breadcrumb links here, so send people to the employee list. */
export default function HrmIndex() {
  redirect('/hrm/employees');
}
