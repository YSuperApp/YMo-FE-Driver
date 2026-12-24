import {Modal, StyleSheet} from 'react-native';

import {View} from '@/components/localized';
import {useDriverDispatch} from '@/stores/driver-dispatch';
import {offerSecondsRemaining} from '@/utils/dispatch-offer';
import {useIncomingTripRingtone} from '@/hooks/use-incoming-trip-ringtone';

import {IncomingTripScreen, type IncomingTripScreenProps} from './incoming-trip-screen';
import {NotificationDialog} from './notification-dialog';

export function DispatchOfferDialog(props: IncomingTripScreenProps) {
  return <Modal transparent animationType="slide" onRequestClose={() => {if (!props.busy && props.remaining > 0) props.onDecline();}}>
    <View style={s.backdrop}>
      <View role="dialog" aria-modal accessibilityLabel="Có chuyến xe mới" accessibilityViewIsModal style={s.dialog}>
        <IncomingTripScreen {...props}/>
      </View>
    </View>
  </Modal>;
}

export function DriverDispatchOverlays() {
  const {offer, now, busy, message, clearMessage, perform} = useDriverDispatch();
  const stopRingtone = useIncomingTripRingtone(offer, busy);
  return <>
    {offer && <DispatchOfferDialog offer={offer} remaining={offerSecondsRemaining(offer.expiresAt, now)}
      busy={busy} error={message} onAccept={() => {stopRingtone(); void perform('accept');}} onDecline={() => {stopRingtone(); void perform('decline');}}/>}
    <NotificationDialog visible={!!message && !offer} message={message} onClose={clearMessage}/>
  </>;
}
const s = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#17233E88'},
  dialog: {width: '100%', maxWidth: 440, height: '100%', maxHeight: 860, backgroundColor: '#FFFFFF', overflow: 'hidden'},
});
