The state marks needed some work because we found they were a bit diofficult to read when scaled down.  
So we iterated on them in Libre Draw.  
Here is what we came up with:  
![alt text](image-116.png)  

Now, all corners are rounded on the parallelogram.  
The letter spacing is increased.   
The slant of the letters is less than the slant of the shape.  
Please regenerate the state brand SVGs with these new specifications.

We also rearranged the Poll List layout again.  
![alt text](image-118.png)  

We have identified four main components of the admin-result-row/manage-result-row:

1. ICON COLUMN: admin-result-row-icon-column/manage-result-row-icon-column
2. CONTENT: admin-result-row-content/manage-result-row-content
3. HEADING: admin-result-row-heading/manage-result-row-heading
4. CONTROLS: admin-result-row-controls/manage-result-row-controls

1. The padding-left of the 1. column can be reduced by 2px.  
The "Live" SVG needs to have the text 50% larger, while reducing the padding within the icon.  
The "Live" icon will be at the top of the column, aligned on the bottom with the 3. heading row.  
The result-open icon will be scaled down to 80% of what it is now.  

2. The content column will contain the Subtitle, if it exists, follow by the current bulletted items with the bullets left justified.  
The Subtitler will have an ellipsis iof it can not fit on one line.  
The content column height will grow as necessary.  

3. The heading row will first render the state SVG. It will have padding-right that equals the padding-left of the 1. icon column.  
Then in the remaining space to the left, the title will be rendered on one line with ellipsis if necessary.  

4. The controls column will currently contains just the chevron (up or down) at the top of the column with 32px padding-top.  
It will have the same padding-right as the 1. icon column.  



For the "Custom Email Message" field, the spece between the line above and below the field needs to be larger:  
![alt text](image-69.png)  
and the default text should be  
"enter your custom email message here"  

Similar to the "Voting notes" field  
as shown in this screenshot:  
![alt text](image-70.png)



On phone device:  

This is how the "Poll starts immediately" and "Poll has no end date"  
field looks:"  
![alt text](image-71.png)  

Move the field up to the same line as the radio label:  
![alt text](image-72.png)






A followup to TWEAK53:  
Make the new Chevron SVG twice a large, and render it in  
--crowdpoll-green-100-percent


The 2nd Go Live button does not n eed to be rendered now.  
![alt text](image-43.png)

We have found that it needs to be made more clear to the user which Steps are okay and which need to be completed.  

We are going to render an icon to the left of the Step name  
as shown in this very rough mockup:  
![alt text](image-26.png)  

To make it fit we moved the step-row-name and the step-row-line to the right.  
We reduced the space between the step-row-name and the step-row-line to make room for the icon.  
We moved the setup-tag over to the right, only about 4px margin/padding is needed to the right of them.  

Here are the rough mockups of the icons we are going to use.  
Please generate SVGs for them.  

DONE  
![alt text](image-21.png)  

PROBLEM  
![alt text](image-22.png)  

NEEDS INPUT  
DEFAULT  
![alt text](image-23.png)  