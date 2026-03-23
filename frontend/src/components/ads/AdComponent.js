import React from 'react';
import { isBrowser } from '../../utils/browser';

export default class AdComponent extends React.Component {
  componentDidMount () {
    if(isBrowser){
		(window.adsbygoogle = window.adsbygoogle || []).push({});
	}
  }

render () {
    return (
        <ins
			className="adsbygoogle"
			style={{ display: "block" }}
			data-ad-client="ca-pub-2326238354605384"
			data-ad-slot="4091451184"
			data-ad-format="auto"
			data-full-width-responsive="true"
		/>
    );
  }
}
