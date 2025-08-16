
function getEmailContent() {
    // Get all visible, non-empty message bodies
    const bodies = Array.from(document.querySelectorAll('.a3s'))
      .filter(el => el.offsetParent !== null && (el.textContent || '').trim().length > 0);
  
    if (!bodies.length) return '';
  
    // In reply view, skip anything after the compose box
    const compose = document.querySelector('[aria-label="Message Body"][contenteditable="true"]');
    const usable = compose
      ? bodies.filter(el => (el.compareDocumentPosition(compose) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
      : bodies;
  
    if (!usable.length) return '';
  
    // Pick the most recent usable body
    const el = usable[usable.length - 1];
  
    // Clean quoted history & signatures
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.gmail_quote, blockquote[type="cite"], .gmail_signature, .signature').forEach(n => n.remove());
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
  
    return (clone.textContent || '').replace(/\u00A0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  

function findComposeToolbar() {
    const selectors=[
        '.btC', 
        '.aDh', 
        '[role="toolbar"]',
        '[role="dialog"]', 
        '.gU.Up'
    ]
    for(const selector of selectors){
        const toolbar = document.querySelector(selector);
        if(toolbar){
            return toolbar;
        }
        
    }
    return null;

}
function createAIButton() {
    const button= document.createElement('div');
    button.className='T-I J-J5-Ji aoO v7 T-I-atl L3';
    button.style.marginRight='8px';
    button.innerHTML='AI Reply';
    button.setAttribute('role', 'button');
    button.setAttribute('data-tooltip', 'Generate AI Reply');
    return button;

}

function injectButton(){
    const existingButton= document.querySelector('.ai-reply-button');
    if(existingButton){
        existingButton.remove();
    }

    const toolbar=findComposeToolbar();
    if(!toolbar){
        console.warn('Compose toolbar not found');
        return;
    }
    const button=createAIButton();
    button.classList.add('ai-reply-button');

    button.addEventListener('click', async()=>{
        try {
            button.innerHTML='Generating...';
            button.disabled=true;
            const emailContent=getEmailContent();
            console.log('Extracted email content:', emailContent);

            const response=await fetch('http://localhost:8080/email/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ emailContent: emailContent , tone:'professional' }),
            })
            if(!response.ok){
                throw new Error('API Request Failed');
            }
            const generatedReply=await response.text();
            const composeBox = document.querySelector('[aria-label="Message Body"][contenteditable="true"]');

            if(composeBox){
                composeBox.focus();
                document.execCommand('insertText', false, generatedReply);

            } else {
                console.warn('Compose box not found');
            }

            
        } catch (error) {
            console.error('Error generating reply:', error);
            button.innerHTML='Error';
            button.disabled=false;
            return;
            
        }
        finally{
            button.innerHTML='AI Reply';
            button.disabled=false;
        }
    })

    toolbar.insertBefore(button, toolbar.firstChild);

}


const observer=new MutationObserver((mutations)=>{
    for(const mutation of mutations){
        const addedNodes=Array.from(mutation.addedNodes);
        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('.aDh,.btC,[role="dialog"]') || node.querySelector('.aDh,.btC,[role="dialog"]'))
        );
        
        if(hasComposeElements){
            console.log('Compose elements detected, injecting content script');
            setTimeout(injectButton,500);
        }
    }
})

observer.observe(document.body,{
    childList: true,
    subtree: true
});