import { toast } from "sonner";
import { ApiError } from "../../api";
import { useAuth } from "./AuthContext";

const NO_POWER_MESSAGE = "Thine sigil hath no power here";

//Wraps a handler so viewers get the toast instead of the action
export function useAdminAction() {
  const { isAdmin, markLoggedOut } = useAuth();

  //The wrapped handler also resolves when blocked, so success steps belong inside the action.
  //Errors other than 401 are rethrown, so callers still need to catch them
  return function adminAction<Args extends unknown[]>(
    action: (...args: Args) => void | Promise<void>,
  ) {
    return async (...args: Args) => {
      //null (still checking) counts as not admin, so nothing runs before the check finishes
      if (!isAdmin) {
        toast(NO_POWER_MESSAGE);
        return;
      }
      try {
        await action(...args);
      } catch (err) {
        //The session expired or was deleted on the server, so the header switches to Log in
        if (err instanceof ApiError && err.status === 401) {
          markLoggedOut();
          toast(NO_POWER_MESSAGE);
          return;
        }
        throw err;
      }
    };
  };
}
